import pool from "../config/db.js";

// ================= MINUTE DATA =================
export const getAvgPerMinute = async (
  deviceId,
  tag,
  from,
  to
) => {
  try {
    const result = await pool.query(
      `
      SELECT
        created_at AS time,
        value AS avg_value
      FROM device_values
      WHERE device_id = $1
        AND tag = $2
        AND created_at BETWEEN $3 AND $4
      ORDER BY created_at
      `,
      [deviceId, tag, from, to]
    );
    return result.rows;
  } catch (err) {
    console.error("Analytics DB Error:",err.message);
    throw err;
  }
};