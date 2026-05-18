import pool from "../config/db.js";


// ================= DEVICE TYPE =================
export const createDeviceType = async (name) => {
  try {
    const result = await pool.query(
      "INSERT INTO device_types(name) VALUES($1) RETURNING *",
      [name]
    );
    return result.rows[0];
  } catch (err) {
    console.error("❌ Create device type error:", err.message);
    throw err;
  }
};

export const getDeviceTypes = async () => {
  try {
    const result = await pool.query(
      "SELECT * FROM device_types ORDER BY id DESC"
    );
    return result.rows;
  } catch (err) {
    console.error("❌ Get device types error:", err.message);
    throw err;
  }
};

export const updateDeviceType = async (id, name) => {
  try {
    const result = await pool.query(
      "UPDATE device_types SET name=$1 WHERE id=$2 RETURNING *",
      [name, id]
    );
    return result.rows[0];
  } catch (err) {
    console.error("❌ Update device type error:", err.message);
    throw err;
  }
};

export const deleteDeviceType = async (id) => {
  try {
    const result = await pool.query(
      "DELETE FROM device_types WHERE id=$1 RETURNING *",
      [id]
    );

    if (result.rows.length === 0) return null;

    return {
      message: "Device type deleted",
      data: result.rows[0]
    };

  } catch (err) {
    console.error("❌ Delete device type error:", err.message);
    throw err;
  }
};

export const assignDeviceTypeToPlant = async (plantId, deviceTypeId) => {
  try {
    const result = await pool.query(
      `
      INSERT INTO plant_device_types (
        plant_id,
        device_type_id
      )
      VALUES ($1,$2)

      ON CONFLICT DO NOTHING

      RETURNING *
      `,
      [plantId, deviceTypeId]
    );

    return result.rows[0] || null;

  } catch (err) {
    console.error("❌ Assign device type error:", err.message);
    throw err;
  }
};


// ================= MAKE =================
export const createMake = async (name, deviceTypeId) => {
  try {
    const result = await pool.query(
      "INSERT INTO makes(name, device_type_id) VALUES($1,$2) RETURNING *",
      [name, deviceTypeId]
    );
    return result.rows[0];
  } catch (err) {
    console.error("❌ Create make error:", err.message);
    throw err;
  }
};

export const getMakes = async (deviceTypeId) => {
  try {
    const result = await pool.query(
      "SELECT * FROM makes WHERE device_type_id=$1 ORDER BY id DESC",
      [deviceTypeId]
    );
    return result.rows;
  } catch (err) {
    console.error("❌ Get makes error:", err.message);
    throw err;
  }
};

export const updateMake = async (id, name, deviceTypeId) => {
  try {
    const result = await pool.query(
      "UPDATE makes SET name=$1, device_type_id=$2 WHERE id=$3 RETURNING *",
      [name, deviceTypeId, id]
    );
    return result.rows[0];
  } catch (err) {
    console.error("❌ Update make error:", err.message);
    throw err;
  }
};

export const deleteMake = async (id) => {
  try {
    const result = await pool.query(
      "DELETE FROM makes WHERE id=$1 RETURNING *",
      [id]
    );

    if (result.rows.length === 0) return null;

    return {
      message: "Make deleted",
      data: result.rows[0]
    };

  } catch (err) {
    console.error("❌ Delete make error:", err.message);
    throw err;
  }
};


// ================= REGISTER =================
export const createRegister = async (data) => {

  const {
    modelId,
    address,
    function_code,
    type,
    multiplier,
    unit,
    display_name,
    tag,
    category,
    is_bitwise,
    description
  } = data;

  try {

    const result = await pool.query(
      `
      INSERT INTO registers (
        model_id,
        address,
        function_code,
        type,
        multiplier,
        unit,
        display_name,
        tag,
        category,
        is_bitwise,
        description
      )
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)

      RETURNING *
      `,
      [
        modelId,
        address,
        function_code,
        type,
        multiplier || 1,
        unit || null,
        display_name,
        tag || null,
        category || null,
        is_bitwise || false,
        description || null
      ]
    );

    return result.rows[0];

  } catch (err) {
    console.error("❌ Create register error:", err.message);
    throw err;
  }
};

export const getRegisters = async (modelId) => {
  try {
    const result = await pool.query(
      "SELECT * FROM registers WHERE model_id=$1 ORDER BY address ASC",
      [modelId]
    );
    return result.rows;
  } catch (err) {
    console.error("❌ Get registers error:", err.message);
    throw err;
  }
};

export const updateRegister = async (id, data) => {

  const {
    address,
    function_code,
    type,
    multiplier,
    unit,
    display_name,
    tag,
    category,
    is_bitwise,
    description
  } = data;

  try {

    const result = await pool.query(
      `
      UPDATE registers SET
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

      RETURNING *
      `,
      [
        address,
        function_code,
        type,
        multiplier || 1,
        unit || null,
        display_name,
        tag || null,
        category || null,
        is_bitwise || false,
        description || null,
        id
      ]
    );

    return result.rows[0];

  } catch (err) {
    console.error("❌ Update register error:", err.message);
    throw err;
  }
};

export const deleteRegister = async (id) => {
  try {
    const result = await pool.query(
      "DELETE FROM registers WHERE id=$1 RETURNING *",
      [id]
    );

    if (result.rows.length === 0) return null;

    return {
      message: "Register deleted",
      data: result.rows[0]
    };

  } catch (err) {
    console.error("❌ Delete register error:", err.message);
    throw err;
  }
};