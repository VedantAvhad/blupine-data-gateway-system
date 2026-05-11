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
from threading import Event
from datetime import datetime, timezone
import json
import socket
from logging.handlers import RotatingFileHandler

import uuid

from queue_db import (
    init_db,
    insert_payload
)

from queue_worker import (
    queue_worker
)

load_dotenv()

BASE_URL = os.getenv("VITE_API_URL")

API_CONFIG_URL = f"{BASE_URL}/api/devices/poller-config"
API_URL = f"{BASE_URL}/api/live-data"
POLLER_HEARTBEAT_URL = (
    f"{BASE_URL}/api/poller/heartbeat"
)

# MAX_QUEUE_SIZE = 1000
# MAX_RETRIES = 5

# batch_queue = []
# retry_queue = []

# BATCH_INTERVAL = 1

running = True

# =========================
# THREAD SAFETY
# =========================
# batch_lock = threading.Lock()
# retry_lock = threading.Lock()

# =========================
# SESSION
# =========================
session = requests.Session()

# =========================
# LOGGING
# =========================
handler = RotatingFileHandler(
    "modbus_poller.log",
    maxBytes=10 * 1024 * 1024,
    backupCount=5
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(message)s",
    handlers=[handler]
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

        if res.status_code != 200:
            raise Exception(f"HTTP {res.status_code}")

        return res.json().get("data", [])

    except Exception as e:
        logging.error(f"Config fetch failed: {e}")
        return []

# =========================
# HELPERS
# =========================
def get_range(registers):
    start = min(r["address"] for r in registers)

    end = max(
        r["address"] + r.get("count", 1) - 1
        for r in registers
    )

    return start, end - start + 1


def map_registers(raw_data, start):
    return {
        start + i: val
        for i, val in enumerate(raw_data)
    }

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

        # ================= U16 =================
        if dtype == "U16":
            value = register_map.get(addr, 0)

        # ================= S16 =================
        elif dtype == "S16":
            val = register_map.get(addr, 0)

            value = (
                val - 65536
                if val > 32767
                else val
            )

        # ================= U32 =================
        elif dtype == "U32":

            r1 = register_map.get(addr, 0)
            r2 = register_map.get(addr + 1, 0)

            if endian == "LITTLE":
                r1, r2 = r2, r1

            value = (r1 << 16) | r2

        # ================= FLOAT32 =================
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

        # ================= BITWISE =================
        if reg.get("is_bitwise"):
            return decode_bits(
                int(value),
                reg.get("bits", [])
            )

        return value

    except Exception as e:
        raise Exception(f"Decode error: {e}")

# =========================
# MODBUS READ
# =========================
def read_registers(
    client,
    start,
    count,
    slave_id,
    function_code
):

    if function_code == 3:
        return client.read_holding_registers(
            start,
            count,
            slave=slave_id
        )

    elif function_code == 4:
        return client.read_input_registers(
            start,
            count,
            slave=slave_id
        )

    else:
        raise ValueError(
            f"Unsupported function code: {function_code}"
        )

# =========================
# PUSH TO BATCH QUEUE
# =========================
# def push_to_backend(device_name, data):

#     payload = {
#         "deviceName": device_name,
#         "timestamp": datetime.now(
#             timezone.utc
#         ).isoformat(),
#         "data": data
#     }

#     try:

#         with batch_lock:

#             if len(batch_queue) >= MAX_QUEUE_SIZE:
#                 logging.warning(
#                     "Batch queue full → dropping payload"
#                 )
#                 return

#             batch_queue.append(payload)

#     except Exception as e:

#         logging.error(
#             f"{device_name} push failed: {e}"
#         )

#         with retry_lock:

#             if len(retry_queue) < MAX_QUEUE_SIZE:

#                 retry_queue.append({
#                     "payload": payload,
#                     "retry": 0
#                 })

def push_to_backend(device_name, data):

    payload = {

        "event_id": str(
            uuid.uuid4()
        ),

        "deviceName": device_name,

        "timestamp": datetime.now(
            timezone.utc
        ).isoformat(),

        "data": data
    }

    try:

        # STORE FIRST
        insert_payload(payload)

    except Exception as e:

        logging.error(
            f"{device_name} queue insert failed: {e}"
        )

# =========================
# RETRY LOOP
# =========================
# def retry_loop():

#     global retry_queue

#     while running:

#         remaining = []

#         with retry_lock:
#             current_retry_queue = retry_queue[:]
#             retry_queue.clear()

#         for item in current_retry_queue:

#             try:

#                 res = session.post(
#                     API_URL,
#                     json=item["payload"],
#                     timeout=3
#                 )

#                 if res.status_code != 200:
#                     raise Exception(
#                         f"HTTP {res.status_code}"
#                     )

#             except Exception as e:

#                 logging.error(
#                     f"Retry failed: {e}"
#                 )

#                 item["retry"] += 1

#                 wait = min(
#                     2 ** item["retry"],
#                     30
#                 )

#                 time.sleep(wait)

#                 if item["retry"] < MAX_RETRIES:
#                     remaining.append(item)

#                 else:
#                     logging.error(
#                         f"Dropped after retries: {item}"
#                     )

#         with retry_lock:
#             retry_queue.extend(remaining)

#         time.sleep(1)

# # =========================
# # BATCH SENDER
# # =========================
# def batch_sender_loop():

#     while running:

#         try:

#             with batch_lock:

#                 if not batch_queue:
#                     payloads = []

#                 else:
#                     payloads = batch_queue[:]
#                     batch_queue.clear()

#             if not payloads:
#                 time.sleep(BATCH_INTERVAL)
#                 continue

#             res = session.post(
#                 f"{API_URL}/batch",
#                 json={"payloads": payloads},
#                 timeout=5
#             )

#             if res.status_code != 200:
#                 raise Exception(
#                     f"HTTP {res.status_code}"
#                 )

#         except Exception as e:

#             logging.error(
#                 f"Batch send failed: {e}"
#             )

#             with retry_lock:

#                 for payload in payloads:

#                     if len(retry_queue) >= MAX_QUEUE_SIZE:
#                         break

#                     retry_queue.append({
#                         "payload": payload,
#                         "retry": 0
#                     })

#         time.sleep(BATCH_INTERVAL)

# =========================
# DEVICE POLLER
# =========================
def poll_device(device, stop_event):

    client = ModbusTcpClient(
        device["ip"],
        port=device.get("port", 502),
        timeout=5
    )

    retry = 0

    while running and not stop_event.is_set():

        try:

            # ================= CONNECT =================
            if not client.connect():

                retry += 1

                wait = min(
                    5 * retry,
                    30
                )

                logging.error(
                    f"{device['device_name']} "
                    f"connect fail → retry in {wait}s"
                )

                time.sleep(wait)

                continue

            retry = 0

            # ================= GROUP BY FC =================
            groups = defaultdict(list)

            for reg in device["registers"]:

                fc = reg.get(
                    "function_code",
                    3
                )

                groups[fc].append(reg)

            decoded = {}

            # ================= READ =================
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

                    logging.error(
                        f"{device['device_name']} "
                        f"read error FC={fc}"
                    )

                    continue

                mapped = map_registers(
                    response.registers,
                    start
                )

                for reg in regs:

                    try:

                        value = decode(
                            mapped,
                            reg
                        )

                        decoded[reg["tag"]] = {
                            "value": value,
                            "unit": reg.get(
                                "unit",
                                ""
                            )
                        }

                    except Exception as e:

                        logging.error(
                            f"{device['device_name']} "
                            f"decode error "
                            f"{reg['tag']}: {e}"
                        )

            logging.info(
                f"{device['device_name']} DATA: {decoded}"
            )

            print(
                f"{device['device_name']} → {decoded}"
            )

            push_to_backend(
                device["device_name"],
                decoded
            )

            time.sleep(
                device.get("poll_interval", 5)
            )

        except Exception as e:

            logging.error(
                f"{device['device_name']} exception: {e}"
            )

            client.close()

            time.sleep(3)

    client.close()

def poller_heartbeat_loop():

    hostname = socket.gethostname()

    while running:

        try:

            session.post(

                POLLER_HEARTBEAT_URL,

                json={
                    "pollerName": hostname,
                    "status": "ONLINE"
                },

                timeout=5

            )

        except Exception as e:

            logging.error(
                f"Heartbeat failed: {e}"
            )

        time.sleep(10)

# =========================
# HOT RELOAD LOOP
# =========================
def poll():

    threads = {}
    config_hashes = {}

    # ================= START WORKERS =================
    # threading.Thread(
    #     target=retry_loop,
    #     daemon=True
    # ).start()

    # threading.Thread(
    #     target=batch_sender_loop,
    #     daemon=True
    # ).start()

    # ================= INIT SQLITE =================
    init_db()

    # ================= START QUEUE WORKER =================
    threading.Thread(
        target=queue_worker,
        args=(lambda: running,),
        daemon=True
    ).start()

    threading.Thread(
        target=poller_heartbeat_loop,
        daemon=True
    ).start()

    # ================= MAIN LOOP =================
    while running:

        devices = fetch_config()

        if not devices:

            logging.warning(
                "No devices from backend"
            )

            time.sleep(5)

            continue

        new_map = {}

        # ================= BUILD HASH MAP =================
        for d in devices:

            device_name = d["device_name"]

            new_map[device_name] = {
                "config": d,
                "hash": json.dumps(
                    d,
                    sort_keys=True
                )
            }

        # ================= START NEW =================
        for device_name, item in new_map.items():

            device = item["config"]
            config_hash = item["hash"]

            if device_name not in threads:

                logging.info(
                    f"Starting {device_name}"
                )

                executor = ThreadPoolExecutor(
                    max_workers=1
                )

                stop_event = Event()

                executor.submit(
                    poll_device,
                    device,
                    stop_event
                )

                threads[device_name] = {
                    "executor": executor,
                    "stop_event": stop_event
                }

                config_hashes[device_name] = config_hash

        # ================= CONFIG CHANGE =================
        for device_name, item in new_map.items():

            if device_name not in threads:
                continue

            new_hash = item["hash"]

            if config_hashes.get(device_name) != new_hash:

                logging.info(
                    f"{device_name} config changed "
                    f"→ restarting"
                )

                threads[device_name][
                    "stop_event"
                ].set()

                threads[device_name][
                    "executor"
                ].shutdown(wait=False)

                executor = ThreadPoolExecutor(
                    max_workers=1
                )

                stop_event = Event()

                executor.submit(
                    poll_device,
                    item["config"],
                    stop_event
                )

                threads[device_name] = {
                    "executor": executor,
                    "stop_event": stop_event
                }

                config_hashes[device_name] = new_hash

        # ================= REMOVE OLD =================
        for device_name in list(threads.keys()):

            if device_name not in new_map:

                logging.info(
                    f"Stopping {device_name}"
                )

                threads[device_name][
                    "stop_event"
                ].set()

                threads[device_name][
                    "executor"
                ].shutdown(wait=False)

                del threads[device_name]

                if device_name in config_hashes:
                    del config_hashes[device_name]

        time.sleep(10)

# =========================
# ENTRY
# =========================
if __name__ == "__main__":
    poll()