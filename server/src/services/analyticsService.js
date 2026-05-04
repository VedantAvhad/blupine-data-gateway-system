import pool from "../config/db.js";

// ================= MINUTE DATA (FAST QUERY) =================
export const getAvgPerMinute = async (deviceId, tag, from, to) => {
  let result;
  try {
    result = await pool.query(
      `
      SELECT 
        minute_bucket as time,
        avg_value
      FROM device_values_minute
    WHERE device_id = $1
      AND tag = $2
      AND minute_bucket BETWEEN $3 AND $4
    ORDER BY minute_bucket
    `,
    [deviceId, tag, from, to]
  );
  } catch (err) {
    console.error("❌ DB Error:", err.message);
    throw err;
  }

  return result.rows;
};