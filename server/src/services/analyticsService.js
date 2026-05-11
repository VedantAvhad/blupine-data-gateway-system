import pool from "../config/db.js";

// ================= MINUTE DATA (FAST QUERY) =================
export const getAvgPerMinute = async (deviceId, tag, from, to) => {
  let result;
  try {
    result = await pool.query(
      `
      SELECT 
        created_at as time,
        value as avg_value
      FROM device_values
    WHERE device_id = $1
      AND tag = $2
      AND created_at BETWEEN $3 AND $4
    ORDER BY created_at
    `,
    [deviceId, tag, from, to]
  );
  } catch (err) {
    console.error("❌ DB Error:", err.message);
    throw err;
  }

  return result.rows;
};