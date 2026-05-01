import pool from "../config/db.js";

// ================= DEVICE TYPE =================
export const createDeviceType = async (name) => {
  const result = await pool.query(
    "INSERT INTO device_types(name) VALUES($1) RETURNING *",
    [name]
  );
  return result.rows[0];
};

export const getDeviceTypes = async () => {
  const result = await pool.query("SELECT * FROM device_types ORDER BY id DESC"); // 🔥 NEW: consistent ordering
  return result.rows;
};

export const updateDeviceType = async (id, name) => {
  const result = await pool.query(
    "UPDATE device_types SET name=$1 WHERE id=$2 RETURNING *",
    [name, id]
  );
  return result.rows[0];
};

export const deleteDeviceType = async (id) => {
  const result = await pool.query(
    "DELETE FROM device_types WHERE id=$1 RETURNING *", // 🔥 NEW: check existence
    [id]
  );

  if (result.rows.length === 0) return null; // 🔥 NEW

  return { message: "Device type deleted", data: result.rows[0] };
};

export const assignDeviceTypeToPlant = async (plantId, deviceTypeId) => {
  const result = await pool.query(
    `INSERT INTO plant_device_types (plant_id, device_type_id)
     VALUES ($1, $2)
     ON CONFLICT DO NOTHING
     RETURNING *`,
    [plantId, deviceTypeId]
  );

  return result.rows[0];
};


// ================= MAKE =================
export const createMake = async (name, deviceTypeId) => {
  const result = await pool.query(
    "INSERT INTO makes(name, device_type_id) VALUES($1,$2) RETURNING *",
    [name, deviceTypeId]
  );
  return result.rows[0];
};

export const getMakes = async (deviceTypeId) => {
  const result = await pool.query(
    "SELECT * FROM makes WHERE device_type_id=$1 ORDER BY id DESC", // 🔥 NEW
    [deviceTypeId]
  );
  return result.rows;
};

export const updateMake = async (id, name, deviceTypeId) => {
  const result = await pool.query(
    "UPDATE makes SET name=$1, device_type_id=$2 WHERE id=$3 RETURNING *",
    [name, deviceTypeId, id]
  );
  return result.rows[0];
};

export const deleteMake = async (id) => {
  const result = await pool.query(
    "DELETE FROM makes WHERE id=$1 RETURNING *", // 🔥 NEW
    [id]
  );

  if (result.rows.length === 0) return null;

  return { message: "Make deleted", data: result.rows[0] };
};


// ================= REGISTER =================
export const createRegister = async (data) => {
  const {
    modelId,
    address,
    functionCode,
    type,
    multiplier,
    unit,
    displayName,
    tag,
    category,
    isBitwise,
    description
  } = data;

  const result = await pool.query(
    `INSERT INTO registers
    (model_id,address,function_code,type,multiplier,unit,display_name,tag,category,is_bitwise,description)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
    RETURNING *`,
    [
      modelId,
      address,
      functionCode,
      type,
      multiplier || 1, // 🔥 NEW: default
      unit || null,    // 🔥 NEW: normalize
      displayName,
      tag || null,
      category || null,
      isBitwise || false,
      description || null
    ]
  );

  return result.rows[0];
};

export const getRegisters = async (modelId) => {
  const result = await pool.query(
    "SELECT * FROM registers WHERE model_id=$1 ORDER BY address ASC", // 🔥 NEW: sorted
    [modelId]
  );
  return result.rows;
};

export const updateRegister = async (id, data) => {
  const {
    address,
    functionCode,
    type,
    multiplier,
    unit,
    displayName,
    tag,
    category,
    isBitwise,
    description
  } = data;

  const result = await pool.query(
    `UPDATE registers SET
      address=$1,
      function_code=$2,
      type=$3,
      multiplier=$4,
      unit=$5,
      display_name=$6,
      tag=$7,
      category=$8,
      is_bitwise=$9,
      description=$10
     WHERE id=$11
     RETURNING *`,
    [
      address,
      functionCode,
      type,
      multiplier || 1, // 🔥 NEW
      unit || null,
      displayName,
      tag || null,
      category || null,
      isBitwise || false,
      description || null,
      id
    ]
  );

  return result.rows[0];
};

export const deleteRegister = async (id) => {
  const result = await pool.query(
    "DELETE FROM registers WHERE id=$1 RETURNING *", // 🔥 NEW
    [id]
  );

  if (result.rows.length === 0) return null;

  return { message: "Register deleted", data: result.rows[0] };
};