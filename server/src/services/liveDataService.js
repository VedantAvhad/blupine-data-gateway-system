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
const deviceCache = new Map(); // 🔥 cache deviceId

// =========================
// GET DEVICE (WITH CACHE)
// =========================
const getDeviceId = async (deviceName) => {
  if (deviceCache.has(deviceName)) {
    return deviceCache.get(deviceName);
  }

  const res = await pool.query(
    "SELECT id FROM devices WHERE name = $1",
    [deviceName]
  );

  if (res.rows.length === 0) {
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

    // 🔥 basic validation
    if (value === null || value === undefined) continue;
    if (isNaN(value)) continue;

    cleaned[tag] = {
      value: Number(value),
      unit: unit || null
    };
  }

  return cleaned;
};

const getHealthStatus = (lastSeen) => {
  if (!lastSeen) return "OFFLINE";

  const diff = Date.now() - new Date(lastSeen).getTime();

  if (diff > 15000) return "OFFLINE";
  if (diff > 5000) return "STALE";

  return "ONLINE";
};

// =========================
// MAIN INGEST
// =========================
export const ingestLiveData = async (deviceName, data, io) => {
  // =========================
  // 1. VALIDATION
  // =========================
  if (!deviceName || !data || typeof data !== "object") {
    throw new Error("Invalid payload");
  }

  const cleanData = sanitizeData(data);

  if (Object.keys(cleanData).length === 0) {
    return; // nothing valid
  }

  // =========================
  // 2. DEVICE ID
  // =========================
  const deviceId = await getDeviceId(deviceName);

  await pool.query(
    `UPDATE devices SET last_seen = NOW() WHERE id = $1`,
    [deviceId]
  );

  // =========================
  // 3. UPSERT LATEST
  // =========================
  const latestValues = [];
  const latestParams = [];
  let i = 1;

  for (const tag in cleanData) {
    const { value, unit } = cleanData[tag];

    latestValues.push(
      `($${i++}, $${i++}, $${i++}, $${i++}, NOW())`
    );

    latestParams.push(deviceId, tag, value, unit);
  }

  if (latestValues.length > 0) {
    await pool.query(
      `
      INSERT INTO device_latest (device_id, tag, value, unit, updated_at)
      VALUES ${latestValues.join(",")}
      ON CONFLICT (device_id, tag)
      DO UPDATE SET
        value = EXCLUDED.value,
        unit = EXCLUDED.unit,
        updated_at = NOW()
      `,
      latestParams
    );
  }

  // =========================
  // 4. EMIT (THROTTLED)
  // =========================
  const now = Date.now();
  const lastEmit = lastEmitMap.get(deviceId) || 0;
  const health = getHealthStatus(new Date());

  if (io && now - lastEmit > EMIT_INTERVAL) {
    io.emit("live-data", {
      device: deviceName,
      data: cleanData,
      health
    });

    lastEmitMap.set(deviceId, now);
  }

  // =========================
  // 5. HISTORY CONTROL
  // =========================
  const lastStored = lastStoredMap.get(deviceId) || 0;

  if (now - lastStored < HISTORY_INTERVAL) {
    return;
  }

  lastStoredMap.set(deviceId, now);

  // =========================
  // 6. INSERT HISTORY
  // =========================
  const historyValues = [];
  const historyParams = [];
  let j = 1;

  for (const tag in cleanData) {
    const { value, unit } = cleanData[tag];

    historyValues.push(
      `($${j++}, $${j++}, $${j++}, $${j++})`
    );

    historyParams.push(deviceId, tag, value, unit);
  }

  if (historyValues.length > 0) {
    await pool.query(
      `
      INSERT INTO device_values (device_id, tag, value, unit)
      VALUES ${historyValues.join(",")}
      `,
      historyParams
    );
  }
};