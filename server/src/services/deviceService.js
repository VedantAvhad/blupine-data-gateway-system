// services/deviceService.js
import pool from "../config/db.js";

// ================= CREATE =================
export const createDevice = async (data) => {
  const { name, modelId, plantId, ip, port, slaveId, protocol } = data;
  try {
    const result = await pool.query(
      `INSERT INTO devices(name, model_id, plant_id, ip, port, slave_id, protocol)
       VALUES($1,$2,$3,$4,$5,$6,$7)
       RETURNING *`,
      [name, modelId, plantId, ip, port, slaveId, protocol]
    );
    return result.rows[0];
  } catch (err) {
    console.error("❌ Create device error:", err.message);
    throw err;
  }
};

// ================= GET =================
export const getDevices = async () => {
  try {
    const result = await pool.query(`
      SELECT 
      d.*,
      p.name as plant_name,
      mo.name as model_name,
      m.name as make_name,
      dt.name as device_type
    FROM devices d
    JOIN plants p
      ON d.plant_id = p.id
    JOIN models mo
      ON d.model_id = mo.id
    JOIN makes m
      ON mo.make_id = m.id
    JOIN device_types dt
      ON m.device_type_id = dt.id
    ORDER BY d.created_at DESC
  `);
    return result.rows;
  } catch (err) {
    console.error("❌ Get devices error:", err.message);
    throw err;
  }
};

// ================= UPDATE =================
export const updateDevice = async (id, data) => {
  const { name, modelId, plantId, ip, port, slaveId, protocol } = data;
  try {
    const result = await pool.query(
    `UPDATE devices SET
      name=$1,
      model_id=$2,
      plant_id=$3,
      ip=$4,
      port=$5,
      slave_id=$6,
      protocol=$7
     WHERE id=$8
     RETURNING *`,
    [name, modelId, plantId, ip, port, slaveId, protocol, id]
  );
    return result.rows[0];
  } catch (err) {
    console.error("❌ Update device error:", err.message);
    throw err;
  }
};

// ================= DELETE =================
export const deleteDevice = async (id) => {
  try {
    const result = await pool.query(
      "DELETE FROM devices WHERE id=$1 RETURNING *",
      [id]
    );
    if (result.rows.length === 0) {
      return null;
    }
    return {
      message: "Device deleted",
      data: result.rows[0]
    };
  } catch (err) {
    console.error("❌ Delete device error:", err.message);
    throw err;
  }
};

// ================= HELPER =================
const getRegisterCount = (type) => {
  if (!type) return 1;
  const normalized = String(type).toUpperCase();
  if (normalized.includes("64")) return 4;
  if (normalized.includes("32")) return 2;
  return 1;
};

// ================= POLLER CONFIG =================
export const getPollerConfig = async () => {
  try {
    const result = await pool.query(`
      SELECT 
        d.id,
        d.name AS device_name,
        d.ip,
        d.port,
        d.slave_id,
        d.protocol,
        r.address,
        r.function_code,
        r.type,
        r.multiplier,
        r.unit,
        r.display_name,
        r.tag,
        r.category,
        r.is_bitwise,
        r.endian,
        rb.bit_position,
        rb.name AS bit_name
      FROM devices d
      JOIN models mo
        ON d.model_id = mo.id
      JOIN registers r
        ON r.model_id = mo.id
      LEFT JOIN register_bits rb
        ON rb.register_id = r.id
      ORDER BY d.id, r.address
    `);

    // ================= GROUP INTO DEVICE STRUCTURE =================
    const map = {};
    result.rows.forEach((row) => {
      // 🔥 initialize device
      if (!map[row.id]) {
        map[row.id] = {
          device_name: row.device_name,
          ip: row.ip,
          port: row.port,
          slave_id: row.slave_id,
          protocol: row.protocol,
          registers: []
        };
      }
      // 🔥 guard
      if (row.address === null || row.address === undefined) return;
      let register = map[row.id].registers.find(
        r => r.address === row.address && r.tag === row.tag
      );
      if (!register) {
        register = {
          address: row.address,
          count: getRegisterCount(row.type),
          function_code: row.function_code,
          type: row.type,
          scale: row.multiplier,
          unit: row.unit,
          tag: row.tag,
          name: row.display_name,
          category: row.category,
          is_bitwise: row.is_bitwise,
          endian: row.endian || "BIG",
          bits: []
        };
        map[row.id].registers.push(register);
      }
      if (row.bit_position !== null) {
        register.bits.push({
          bit: row.bit_position,
          name: row.bit_name
        });
      }
    });
    return Object.values(map);
  } catch (err) {
    console.error("❌ Get poller config error:", err.message);
    throw err;
  }
};
// ================= DEVICE HEALTH =================
export const getDeviceHealth = async () => {

  try {
    const result = await pool.query(`
      SELECT
        d.id,
        d.name,
        dh.status,
        dh.last_seen,
        dh.reconnect_count,
        dh.last_error,
        dh.updated_at
      FROM devices d
      LEFT JOIN device_health dh
      ON d.id = dh.device_id
      ORDER BY d.name ASC
    `);
    return result.rows;
  } catch (err) {
    console.error("❌ Get device health error:",err.message);
    throw err;
  }
};