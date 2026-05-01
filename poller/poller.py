import time
import logging
import struct
import signal
import requests
from concurrent.futures import ThreadPoolExecutor
from pymodbus.client import ModbusTcpClient
import os
from dotenv import load_dotenv

load_dotenv()
BASE_URL = os.getenv("VITE_API_URL")
# =========================
# CONFIG
# =========================


API_CONFIG_URL = f"{BASE_URL}/api/devices/poller-config"
API_URL = f"{BASE_URL}/api/live-data"

MAX_QUEUE_SIZE = 1000

retry_queue = []
running = True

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
# FETCH CONFIG (DB-driven)
# =========================
def fetch_config():
    try:
        res = requests.get(API_CONFIG_URL, timeout=5)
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
# DECODE ENGINE
# =========================
def decode(register_map, reg):
    addr = reg["address"]
    dtype = reg["type"]
    scale = reg.get("scale", 1)
    endian = reg.get("endian", "BIG")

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

    return round(value * scale, 3)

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
        "deviceId": device_id,
        "data": data
    }

    try:
        res = requests.post(API_URL, json=payload, timeout=3)

        if res.status_code != 200:
            raise Exception(f"HTTP {res.status_code}")

    except Exception as e:
        logging.error(f"{device_id} push failed: {e}")

        if len(retry_queue) < MAX_QUEUE_SIZE:
            retry_queue.append(payload)

def retry_failed():
    global retry_queue

    success = []

    for item in retry_queue:
        try:
            res = requests.post(API_URL, json=item, timeout=3)
            if res.status_code == 200:
                success.append(item)
        except:
            break

    retry_queue = [i for i in retry_queue if i not in success]

# =========================
# DEVICE POLLER
# =========================
def poll_device(device):
    client = ModbusTcpClient(device["ip"], port=device.get("port", 502), timeout=3)

    retry = 0

    while running:
        try:
            if not client.connected:
                if not client.connect():
                    retry += 1
                    wait = min(5 * retry, 30)
                    logging.error(f"{device['device_id']} connect fail → retry {wait}s")
                    time.sleep(wait)
                    continue

                logging.info(f"{device['device_id']} connected")
                retry = 0

            # 🔥 RANGE
            start, count = get_range(device["registers"])

            # 🔥 FIXED: function_code selection
            function_code = device["registers"][0].get("function_code", 3)

            response = read_registers(
                client,
                start,
                count,
                device["slave_id"],
                function_code
            )

            if response.isError():
                logging.error(f"{device['device_id']} read error")
                time.sleep(2)
                continue

            mapped = map_registers(response.registers, start)

            decoded = {}

            for reg in device["registers"]:
                try:
                    value = decode(mapped, reg)

                    decoded[reg["tag"]] = {
                        "value": value,
                        "unit": reg.get("unit", "")
                    }

                except Exception as e:
                    logging.error(f"{device['device_id']} decode error {reg['tag']}: {e}")

            logging.info(f"{device['device_id']} DATA: {decoded}")
            print(f"{device['device_id']} → {decoded}")

            push_to_backend(device["device_id"], decoded)
            retry_failed()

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