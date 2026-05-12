import pool from "./db.js";

// UUID (already yours)
export const enableUUID = async () => {
  try {
    await pool.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp";`);
    await pool.query(`CREATE EXTENSION IF NOT EXISTS pgcrypto;`);
    console.log("✅ UUID extensions ready");
  } catch (err) {
    console.error("Error enabling UUID extensions:", err.message);
  }
};

export const initUsersTable = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT DEFAULT 'VIEWER',
        created_at TIMESTAMP DEFAULT NOW(),

        -- 🔥 NEW: prevent empty username
        CONSTRAINT chk_username_not_empty CHECK (length(username) > 0)
      );
    `);

    // 🔥 NEW: faster login lookup
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    `);

    console.log("✅ users ready");
  } catch (err) {
    console.error("Error creating users:", err.message);
  }
};

export const initDeviceTypesTable = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS device_types (
        id SERIAL PRIMARY KEY,
        name TEXT UNIQUE NOT NULL
      );
    `);

    console.log("✅ device_types ready");
  } catch (err) {
    console.error("Error creating device_types:", err.message);
  }
};

export const initMakesTable = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS makes (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        device_type_id INT REFERENCES device_types(id) ON DELETE CASCADE,

        -- 🔥 NEW: avoid duplicate make per device type
        UNIQUE (name, device_type_id)
      );
    `);

    console.log("✅ makes ready");
  } catch (err) {
    console.error("Error creating makes:", err.message);
  }
};

export const initModelsTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS models (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      make_id INT REFERENCES makes(id) ON DELETE CASCADE,

      -- 🔥 NEW: prevent duplicate model per make
      UNIQUE (name, make_id)
    );
  `);

  console.log("✅ models ready");
};

export const initRegistersTable = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS registers (
        id SERIAL PRIMARY KEY,

        model_id INT REFERENCES models(id) ON DELETE CASCADE,

        address INT NOT NULL,
        function_code INT NOT NULL,

        type TEXT CHECK (type IN ('U16','S16','U32','S32','FLOAT32')) NOT NULL,
        multiplier NUMERIC DEFAULT 1,

        unit TEXT,
        display_name TEXT NOT NULL,
        tag TEXT,

        category TEXT,
        is_bitwise BOOLEAN DEFAULT FALSE,
        description TEXT,

        UNIQUE (model_id, address),
        UNIQUE (model_id, tag),

        -- 🔥 NEW: valid Modbus function codes only
        CONSTRAINT chk_function_code CHECK (function_code IN (1,2,3,4)),

        -- 🔥 NEW: prevent negative address
        CONSTRAINT chk_address_positive CHECK (address >= 0)
      );
    `);

    // existing index
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_registers_model
      ON registers(model_id);
    `);

    console.log("✅ registers ready");
  } catch (err) {
    console.error("Error creating registers:", err.message);
  }
};

export const initRegisterBitsTable = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS register_bits (
        id SERIAL PRIMARY KEY,
        register_id INT REFERENCES registers(id) ON DELETE CASCADE,
        bit_position INT NOT NULL,
        name TEXT NOT NULL,
        description TEXT,

        unique (register_id, bit_position),

        -- 🔥 NEW: bit must be 0–31
        CONSTRAINT chk_bit_range CHECK (bit_position >= 0 AND bit_position <= 31)
      );
    `);

    console.log("✅ register_bits ready");
  } catch (err) {
    console.error("Error creating register_bits:", err.message);
  }
};

export const initPlantsTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS plants (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      location TEXT,
      created_at TIMESTAMP DEFAULT NOW(),

      -- 🔥 NEW: prevent duplicate plant names
      UNIQUE(name)
    );
  `);

  console.log("✅ plants ready");
};

export const initPlantDeviceTypesTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS plant_device_types (
      id SERIAL PRIMARY KEY,
      plant_id INT REFERENCES plants(id) ON DELETE CASCADE,
      device_type_id INT REFERENCES device_types(id) ON DELETE CASCADE,

      UNIQUE (plant_id, device_type_id)
    );
  `);

  console.log("✅ plant_device_types ready");
};

export const initDevicesTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS devices (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,

      plant_id INT REFERENCES plants(id) ON DELETE CASCADE,
      model_id INT REFERENCES models(id) ON DELETE CASCADE,

      ip TEXT NOT NULL,
      port INT DEFAULT 502,
      slave_id INT NOT NULL,
      protocol TEXT DEFAULT 'MODBUS_TCP',

      created_at TIMESTAMP DEFAULT NOW(),
      last_seen TIMESTAMP,

      UNIQUE(ip, port, slave_id),

      -- 🔥 NEW: valid port range
      CONSTRAINT chk_port_range CHECK (port >= 1 AND port <= 65535),

      -- 🔥 NEW: valid slave id range
      CONSTRAINT chk_slave_range CHECK (slave_id >= 1 AND slave_id <= 255)
    );
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_devices_model
    ON devices(model_id);
  `);

  // 🔥 NEW: fast lookup for live ingestion
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_devices_name
    ON devices(name);
  `);

  console.log("✅ devices ready");
};

export const initDeviceValuesTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS device_values (
      id SERIAL PRIMARY KEY,
      event_id TEXT,
      device_id INT REFERENCES devices(id) ON DELETE CASCADE,
      tag TEXT,
      value NUMERIC,
      unit TEXT,
      created_at TIMESTAMP DEFAULT NOW(),
      UNIQUE(event_id, tag)
    );
  `);
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_device_time
    ON device_values(device_id, created_at DESC);
  `);
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_device_event
    ON device_values(event_id);
  `);
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_raw_tag_time
    ON device_values(tag, created_at DESC);
  `);
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_raw_created
    ON device_values(created_at DESC);
  `);
    console.log("✅ device_values ready");
};

export const initDeviceValuesDayTable = async () => {

  await pool.query(`

    CREATE TABLE IF NOT EXISTS device_values_day (

      id SERIAL PRIMARY KEY,

      device_id INT
      REFERENCES devices(id)
      ON DELETE CASCADE,

      tag TEXT,

      day_bucket DATE,

      avg_value NUMERIC,

      min_value NUMERIC,

      max_value NUMERIC,

      UNIQUE(device_id, tag, day_bucket)

    );

  `);

  await pool.query(`

    CREATE INDEX IF NOT EXISTS idx_day_lookup

    ON device_values_day(
      device_id,
      tag,
      day_bucket DESC
    );

  `);

  console.log(
    "✅ device_values_day ready"
  );

};

export const initDeviceLatestTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS device_latest (
      device_id INT REFERENCES devices(id) ON DELETE CASCADE,
      tag TEXT,
      value NUMERIC,
      unit TEXT,
      updated_at TIMESTAMP DEFAULT NOW(),
      PRIMARY KEY (device_id, tag)
    );
  `);

  console.log("✅ device_latest ready");
};

export const initDeviceEventsTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS device_events (
      id SERIAL PRIMARY KEY,
      device_id INT REFERENCES devices(id) ON DELETE CASCADE,
      tag TEXT,
      value NUMERIC,
      event_type TEXT,
      message TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_events_device_time
    ON device_events(device_id, created_at DESC);
  `);

  console.log("✅ device_events ready");
};

export const initDeviceHealthTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS device_health (
      device_id INT PRIMARY KEY
      REFERENCES devices(id)
      ON DELETE CASCADE,
      status TEXT DEFAULT 'OFFLINE',
      last_seen TIMESTAMP,
      reconnect_count INT DEFAULT 0,
      last_error TEXT,
      updated_at TIMESTAMP DEFAULT NOW()
    );
  `);
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_health_status
    ON device_health(status);
  `);
  console.log("✅ device_health ready");
};

export const initPollerHeartbeatTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS poller_heartbeat (
      id SERIAL PRIMARY KEY,
      poller_name TEXT UNIQUE,
      status TEXT DEFAULT 'ONLINE',
      last_seen TIMESTAMP DEFAULT NOW(),
      last_error TEXT,
      updated_at TIMESTAMP DEFAULT NOW()
    );
  `);
  console.log("✅ poller_heartbeat ready");
};

export const initAlarmRulesTable = async () => {

  await pool.query(`

    CREATE TABLE IF NOT EXISTS alarm_rules (

      id SERIAL PRIMARY KEY,

      device_id INT
      REFERENCES devices(id)
      ON DELETE CASCADE,

      tag TEXT NOT NULL,

      alarm_type TEXT CHECK (alarm_type IN ('HIGH', 'LOW', 'SPIKE')) NOT NULL,

      threshold NUMERIC NOT NULL,

      enabled BOOLEAN DEFAULT TRUE,

      created_at TIMESTAMP DEFAULT NOW(),

      UNIQUE(device_id, tag, alarm_type)

    );

  `);

  console.log(
    "✅ alarm_rules ready"
  );

};

export const initAlarmHistoryTable = async () => {

  await pool.query(`

    CREATE TABLE IF NOT EXISTS alarm_history (

      id SERIAL PRIMARY KEY,

      device_id INT
      REFERENCES devices(id)
      ON DELETE CASCADE,

      tag TEXT,

      value NUMERIC,

      alarm_type TEXT,

      message TEXT,

      status TEXT DEFAULT 'ACTIVE'
      CHECK (status IN ('ACTIVE', 'CLEARED')),

      acknowledged BOOLEAN DEFAULT FALSE,

      acknowledged_by INT
      REFERENCES users(id),

      acknowledged_at TIMESTAMP,

      created_at TIMESTAMP DEFAULT NOW(),

      cleared_at TIMESTAMP

    );

  `);

  await pool.query(`

    CREATE INDEX IF NOT EXISTS idx_alarm_lookup

    ON alarm_history(
      device_id,
      tag,
      created_at DESC
    );

  `);

  console.log(
    "✅ alarm_history ready"
  );

};

export const initActiveAlarmsTable = async () => {

  await pool.query(`

    CREATE TABLE IF NOT EXISTS active_alarms (

      id SERIAL PRIMARY KEY,

      device_id INT
      REFERENCES devices(id)
      ON DELETE CASCADE,

      tag TEXT,

      alarm_type TEXT,

      alarm_history_id INT
      REFERENCES alarm_history(id)
      ON DELETE CASCADE,

      created_at TIMESTAMP DEFAULT NOW(),

      UNIQUE(device_id, tag, alarm_type)

    );

  `);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_active_alarm_lookup
    ON active_alarms(device_id, tag, alarm_type);`);
  console.log(
    "✅ active_alarms ready"
  );

};

export const initAllTables = async () => {
  // const client = await pool.connect();

  try {
    // await client.query("BEGIN");

    await enableUUID();

    // BASE TABLES
    await initUsersTable();
    await initDeviceTypesTable();
    await initMakesTable();

    // DEPENDENT TABLES
    await initModelsTable();
    await initPlantsTable();
    await initPlantDeviceTypesTable();

    // FINAL LAYER
    await initDevicesTable();
    await initRegistersTable();
    await initRegisterBitsTable();
    await initDeviceValuesTable();
    await initDeviceValuesDayTable();
    await initDeviceLatestTable();
    await initDeviceEventsTable();
    await initDeviceHealthTable();
    await initPollerHeartbeatTable();
    await initAlarmRulesTable();
    await initAlarmHistoryTable();
    await initActiveAlarmsTable();
    // await client.query("COMMIT");
    console.log("✅ All tables initialized successfully");
  } catch (err) {
    // await client.query("ROLLBACK");
    console.error("❌ Error initializing tables:", err.message);
  } finally {
    // client.release();
  }
};