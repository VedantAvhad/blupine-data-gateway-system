import time
import logging
import struct
import signal
import requests
from concurrent.futures import ThreadPoolExecutor
from pymodbus.client import ModbusTcpClient
import os
from dotenv import load_dotenv
from collections import defaultdict
import threading

load_dotenv()

BASE_URL = os.getenv("VITE_API_URL")

API_CONFIG_URL = f"{BASE_URL}/api/devices/poller-config"
API_URL = f"{BASE_URL}/api/live-data"

MAX_QUEUE_SIZE = 1000
MAX_RETRIES = 5

retry_queue = []
running = True

# =========================
# SESSION (🔥 improvement)
# =========================
session = requests.Session()

# =========================
# LOGGING
# =========================
logging.basicConfig(
    filename="modbus_poller.log",
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(message)s"
)

# =========================
# SIGNAL HANDLING
# =========================
def stop_signal(*args):
    global running
    running = False
    logging.info("🛑 Poller shutting down...")

signal.signal(signal.SIGINT, stop_signal)
signal.signal(signal.SIGTERM, stop_signal)

# =========================
# FETCH CONFIG
# =========================
def fetch_config():
    try:
        res = session.get(API_CONFIG_URL, timeout=5)
        return res.json().get("data", [])
    except Exception as e:
        logging.error(f"Config fetch failed: {e}")
        return []

# =========================
# HELPERS
# =========================
def get_range(registers):
    start = min(r["address"] for r in registers)
    end = max(r["address"] + r.get("count", 1) - 1 for r in registers)
    return start, end - start + 1

def map_registers(raw_data, start):
    return {start + i: val for i, val in enumerate(raw_data)}

# =========================
# BITWISE
# =========================
def decode_bits(value, bits):
    active = []
    for b in bits:
        if value & (1 << b["bit"]):
            active.append(b["name"])
    return active

# =========================
# DECODE ENGINE
# =========================
def decode(register_map, reg):
    addr = reg["address"]
    dtype = reg["type"]
    scale = reg.get("scale", 1)
    endian = reg.get("endian", "BIG")

    try:
        if dtype == "U16":
            value = register_map.get(addr, 0)

        elif dtype == "S16":
            val = register_map.get(addr, 0)
            value = val - 65536 if val > 32767 else val

        elif dtype == "U32":
            r1 = register_map.get(addr, 0)
            r2 = register_map.get(addr + 1, 0)
            if endian == "LITTLE":
                r1, r2 = r2, r1
            value = (r1 << 16) | r2

        elif dtype == "FLOAT32":
            r1 = register_map.get(addr, 0)
            r2 = register_map.get(addr + 1, 0)
            if endian == "LITTLE":
                r1, r2 = r2, r1
            raw = struct.pack(">HH", r1, r2)
            value = struct.unpack(">f", raw)[0]

        else:
            raise ValueError(f"Unsupported type: {dtype}")

        value = round(value * scale, 3)

        if reg.get("is_bitwise"):
            return decode_bits(int(value), reg.get("bits", []))

        return value

    except Exception as e:
        raise Exception(f"Decode error: {e}")

# =========================
# MODBUS READ
# =========================
def read_registers(client, start, count, slave_id, function_code):
    if function_code == 3:
        return client.read_holding_registers(start, count, slave=slave_id)
    elif function_code == 4:
        return client.read_input_registers(start, count, slave=slave_id)
    else:
        raise ValueError(f"Unsupported function code: {function_code}")

# =========================
# PUSH + RETRY
# =========================
def push_to_backend(device_id, data):
    payload = {
        "device": device_id,
        "data": data
    }

    try:
        res = session.post(API_URL, json=payload, timeout=3)

        if res.status_code != 200:
            raise Exception(f"HTTP {res.status_code}")

    except Exception as e:
        logging.error(f"{device_id} push failed: {e}")

        if len(retry_queue) < MAX_QUEUE_SIZE:
            retry_queue.append({
                "payload": payload,
                "retry": 0
            })

# =========================
# RETRY LOOP (🔥 FIXED)
# =========================
def retry_loop():
    global retry_queue

    while running:
        remaining = []

        for item in retry_queue:
            try:
                res = session.post(API_URL, json=item["payload"], timeout=3)

                if res.status_code != 200:
                    raise Exception("Retry failed")

            except:
                item["retry"] += 1

                if item["retry"] < MAX_RETRIES:
                    remaining.append(item)
                else:
                    logging.error(f"Dropped after retries: {item}")

        retry_queue = remaining
        time.sleep(2)

# =========================
# DEVICE POLLER
# =========================
def poll_device(device):
    client = ModbusTcpClient(
        device["ip"],
        port=device.get("port", 502),
        timeout=3
    )

    retry = 0

    while running:
        try:
            # 🔥 SAFE CONNECT
            if not client.connect():
                retry += 1
                wait = min(5 * retry, 30)

                logging.error(
                    f"{device['device_id']} connect fail → retry in {wait}s"
                )

                time.sleep(wait)
                continue

            retry = 0

            # ================= GROUP BY FC (🔥 FIX)
            groups = defaultdict(list)

            for reg in device["registers"]:
                fc = reg.get("function_code", 3)
                groups[fc].append(reg)

            decoded = {}

            for fc, regs in groups.items():
                start, count = get_range(regs)

                response = read_registers(
                    client,
                    start,
                    count,
                    device["slave_id"],
                    fc
                )

                if response.isError():
                    logging.error(f"{device['device_id']} read error FC={fc}")
                    continue

                mapped = map_registers(response.registers, start)

                for reg in regs:
                    try:
                        value = decode(mapped, reg)

                        decoded[reg["tag"]] = {
                            "value": value,
                            "unit": reg.get("unit", "")
                        }

                    except Exception as e:
                        logging.error(
                            f"{device['device_id']} decode error {reg['tag']}: {e}"
                        )

            logging.info(f"{device['device_id']} DATA: {decoded}")
            print(f"{device['device_id']} → {decoded}")

            push_to_backend(device["device_id"], decoded)

            time.sleep(device.get("poll_interval", 5))

        except Exception as e:
            logging.error(f"{device['device_id']} exception: {e}")
            client.close()
            time.sleep(3)

# =========================
# HOT RELOAD LOOP
# =========================
def poll():
    threads = {}

    # 🔥 start retry worker
    threading.Thread(target=retry_loop, daemon=True).start()

    while running:
        devices = fetch_config()

        if not devices:
            logging.warning("No devices from backend")
            time.sleep(5)
            continue

        new_map = {d["device_id"]: d for d in devices}

        # START NEW
        for device_id, device in new_map.items():
            if device_id not in threads:
                logging.info(f"Starting {device_id}")

                executor = ThreadPoolExecutor(max_workers=1)
                executor.submit(poll_device, device)

                threads[device_id] = executor

        # REMOVE OLD
        for device_id in list(threads.keys()):
            if device_id not in new_map:
                logging.info(f"Stopping {device_id}")
                del threads[device_id]

        time.sleep(10)

# =========================
# ENTRY
# =========================
if __name__ == "__main__":
    poll()