import pool from "../config/db.js";

// =========================
// CONFIG
// =========================
const HISTORY_INTERVAL = 60 * 1000;
const EMIT_INTERVAL = 1000;

// =========================
// IN-MEMORY STATE
// =========================
const lastStoredMap = new Map();
const lastEmitMap = new Map();
const deviceCache = new Map();
const lastValueMap = new Map();

// =========================
// DB HELPER (centralized)
// =========================
const dbQuery = async (query, params) => {
  try {
    return await pool.query(query, params);
  } catch (err) {
    console.error("❌ DB error:", err.message);
    throw err;
  }
};

// =========================
// GET DEVICE (WITH CACHE)
// =========================
const getDeviceId = async (deviceName) => {
  if (deviceCache.has(deviceName)) {
    return deviceCache.get(deviceName);
  }

  const res = await dbQuery(
    "SELECT id FROM devices WHERE name = $1",
    [deviceName]
  );

  if (!res || res.rows.length === 0) {
    throw new Error(`Device not found: ${deviceName}`);
  }

  const id = res.rows[0].id;
  deviceCache.set(deviceName, id);

  return id;
};

// =========================
// VALIDATE DATA
// =========================
const sanitizeData = (data) => {
  const cleaned = {};

  for (const tag in data) {
    const entry = data[tag];
    if (!entry || typeof entry !== "object") continue;

    let { value, unit } = entry;

    if (value === null || value === undefined) continue;
    if (isNaN(value)) continue;

    cleaned[tag] = {
      value: Number(value),
      unit: unit || null,
    };
  }

  return cleaned;
};

// =========================
// HEALTH
// =========================
const getHealthStatus = (lastSeen) => {
  if (!lastSeen) return "OFFLINE";

  const diff = Date.now() - new Date(lastSeen).getTime();

  if (diff > 15000) return "OFFLINE";
  if (diff > 5000) return "STALE";

  return "ONLINE";
};

// =========================
// EVENT DETECTION
// =========================
// =========================
// EVENT DETECTION
// =========================
const checkForEvents = (deviceId, data) => {
  const events = [];

  for (const tag in data) {
    const current = data[tag].value;

    if (typeof current !== "number") continue;

    const key = `${deviceId}_${tag}`;
    const previous = lastValueMap.get(key);

    // ================= SPIKE =================
    if (
      previous !== undefined &&
      previous !== current &&
      Math.abs(current - previous) > 50
    ) {
      events.push({
        tag,
        value: current,
        type: "SPIKE",
        message: `Sudden change in ${tag}`,
      });
    }

    // ================= HIGH =================
    if (current > 1000) {
      events.push({
        tag,
        value: current,
        type: "HIGH",
        message: `${tag} exceeded limit`,
      });
    }

    // ================= LOW =================
    if (current < 10) {
      events.push({
        tag,
        value: current,
        type: "LOW",
        message: `${tag} below limit`,
      });
    }

    lastValueMap.set(key, current);
  }

  return events;
};

// =========================
// MAIN INGEST
// =========================
export const ingestLiveData = async (
    eventId,
    deviceName,
    data,
    io,
    timestamp = null
  ) => {
  // 1. VALIDATION
  if (!deviceName || !data || typeof data !== "object") {
    throw new Error("Invalid payload");
  }

  const cleanData = sanitizeData(data);
  if (Object.keys(cleanData).length === 0) return;

  // 2. DEVICE ID
  const deviceId = await getDeviceId(deviceName);

  // 2.5 EVENTS
  const events = checkForEvents(deviceId, cleanData);

  if (events.length > 0) {
    try {
      const values = [];
      const params = [];
      let i = 1;

      for (const e of events) {
        values.push(`($${i++}, $${i++}, $${i++}, $${i++}, $${i++}, NOW())`);
        params.push(deviceId, e.tag, e.value, e.type, e.message);
      }

      const result = await pool.query(
        `
        INSERT INTO device_events(device_id, tag, value, event_type, message, created_at)
        VALUES ${values.join(",")}
        RETURNING created_at
        `,
        params
      );
      if (io) {
        result.rows.forEach((row, index) => {
          io.emit("event", {
            deviceName,
            ...events[index],
            created_at: row.created_at,
          });
        });
      }
    } catch (err) {
      console.error("❌ Event batch insert error:", err.message);
    }
  }

  // UPDATE LAST SEEN
  try {
    await dbQuery(
      `
      UPDATE devices
      SET last_seen = NOW()
      WHERE id = $1
      `,
      [deviceId]
    );
    await dbQuery(
      `
      INSERT INTO device_health (
        device_id,
        status,
        last_seen,
        updated_at
      )
      VALUES (
        $1,
        'ONLINE',
        NOW(),
        NOW()
      )
      ON CONFLICT (device_id)
      DO UPDATE SET
        status = 'ONLINE',
        last_seen = NOW(),
        updated_at = NOW(),
        reconnect_count =
        CASE
          WHEN device_health.status != 'ONLINE'
          THEN device_health.reconnect_count + 1
          ELSE device_health.reconnect_count
        END
      `,
      [deviceId]
    );
  } catch (err) {
    console.error(
      "❌ Health update error:",
      err.message
    );
  }

  // =========================
  // 3. UPSERT LATEST
  // =========================
  const latestValues = [];
  const latestParams = [];
  let i = 1;

  for (const tag in cleanData) {
    const { value, unit } = cleanData[tag];
    if (typeof value !== "number") continue;

    latestValues.push(`($${i++}, $${i++}, $${i++}, $${i++}, $${i++})`);
    latestParams.push(deviceId, tag, value, unit, timestamp || new Date().toISOString());
  }

  if (latestValues.length > 0) {
    try {
      await dbQuery(
        `
        INSERT INTO device_latest (device_id, tag, value, unit, updated_at)
        VALUES ${latestValues.join(",")}
        ON CONFLICT (device_id, tag)
        DO UPDATE SET
          value = EXCLUDED.value,
          unit = EXCLUDED.unit,
          updated_at = EXCLUDED.updated_at
        `,
        latestParams
      );
    } catch (err) {
      console.error("❌ Latest upsert error:", err.message);
    }
  }

  // =========================
  // 4. EMIT (THROTTLED)
  // =========================
  const now = Date.now();
  const lastEmit = lastEmitMap.get(deviceId) || 0;

  let lastSeen = null;
  try {
    const res = await dbQuery(
      "SELECT last_seen FROM devices WHERE id=$1",
      [deviceId]
    );
    lastSeen = res.rows[0]?.last_seen;
  } catch {}

  const health = getHealthStatus(lastSeen);

  if (io && now - lastEmit > EMIT_INTERVAL) {
    io.emit("live-data", {
      deviceName,
      data: cleanData,
      health,
    });

    lastEmitMap.set(deviceId, now);
  }

  // =========================
  // 5. HISTORY CONTROL
  // =========================
  const lastStored = lastStoredMap.get(deviceId) || 0;

  if (now - lastStored < HISTORY_INTERVAL) return;

  lastStoredMap.set(deviceId, now);

  // =========================
  // 6. INSERT HISTORY
  // =========================
  const historyValues = [];
  const historyParams = [];
  let j = 1;

  for (const tag in cleanData) {
    const { value, unit } = cleanData[tag];
    if (typeof value !== "number") continue;

    historyValues.push(`($${j++}, $${j++}, $${j++}, $${j++}, $${j++}, $${j++})`);
    historyParams.push(eventId, deviceId, tag, value, unit, timestamp || new Date().toISOString());
  }

  if (historyValues.length > 0) {
    try {
      await dbQuery(
        `
        INSERT INTO device_values (event_id, device_id, tag, value, unit, created_at)
        VALUES ${historyValues.join(",")}
        ON CONFLICT (event_id, tag)
        DO NOTHING
        `,
        historyParams
      );
    } catch (err) {
      console.error("❌ History insert error:", err.message);
    }
  }
};