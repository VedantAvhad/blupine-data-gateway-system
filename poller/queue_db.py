import sqlite3
import json
import os
import threading

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

DB_PATH = os.path.join(
    BASE_DIR,
    "queue.db"
)

db_lock = threading.Lock()
MAX_QUEUE_RECORDS = 100000


# =========================
# CONNECTION
# =========================
def get_connection():

    conn = sqlite3.connect(
        DB_PATH,
        check_same_thread=False
    )

    conn.row_factory = sqlite3.Row

    return conn


# =========================
# INIT DB
# =========================
def init_db():

    with db_lock:

        conn = get_connection()

        cursor = conn.cursor()

        # Better crash safety
        cursor.execute(
            "PRAGMA journal_mode=WAL;"
        )

        cursor.execute("""

            CREATE TABLE IF NOT EXISTS telemetry_queue (

                id INTEGER PRIMARY KEY AUTOINCREMENT,

                event_id TEXT UNIQUE NOT NULL,

                payload TEXT NOT NULL,

                retry_count INTEGER DEFAULT 0,

                last_error TEXT,

                created_at DATETIME DEFAULT CURRENT_TIMESTAMP

            )

        """)

        conn.commit()
        conn.close()


# =========================
# INSERT PAYLOAD
# =========================
def insert_payload(payload):

    with db_lock:

        conn = get_connection()

        cursor = conn.cursor()

        cursor.execute("""
            SELECT COUNT(*)
            FROM telemetry_queue
        """)

        count = cursor.fetchone()[0]

        if count >= MAX_QUEUE_RECORDS:

            raise Exception(
                "Queue limit exceeded"
            )

        cursor.execute("""

            INSERT OR IGNORE INTO telemetry_queue (
                event_id,
                payload
            )

            VALUES (?, ?)

        """, (
            payload["event_id"],
            json.dumps(payload)
        ))

        conn.commit()
        conn.close()


# =========================
# FETCH PENDING
# =========================
def fetch_pending(limit=50):

    with db_lock:

        conn = get_connection()

        cursor = conn.cursor()

        cursor.execute("""

            SELECT *
            FROM telemetry_queue
            ORDER BY created_at ASC
            LIMIT ?

        """, (limit,))

        rows = cursor.fetchall()

        conn.close()

        return rows


# =========================
# DELETE ACKED
# =========================
def delete_acked(event_ids):

    if not event_ids:
        return

    with db_lock:

        conn = get_connection()

        cursor = conn.cursor()

        placeholders = ",".join(
            ["?"] * len(event_ids)
        )

        cursor.execute(f"""

            DELETE FROM telemetry_queue
            WHERE event_id IN ({placeholders})

        """, event_ids)

        conn.commit()
        conn.close()


# =========================
# UPDATE RETRY
# =========================
def update_retry(event_id, error):

    with db_lock:

        conn = get_connection()

        cursor = conn.cursor()

        cursor.execute("""

            UPDATE telemetry_queue

            SET
                retry_count = retry_count + 1,
                last_error = ?

            WHERE event_id = ?

        """, (
            str(error),
            event_id
        ))

        conn.commit()
        conn.close()