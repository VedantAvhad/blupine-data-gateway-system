import pool from "../config/db.js";

export const runMinuteAggregation = async () => {
  try {
  await pool.query(`
    INSERT INTO device_values_minute (device_id, tag, minute_bucket, avg_value)
    SELECT
      device_id,
      tag,
      date_trunc('minute', created_at) as minute_bucket,
      AVG(value)
    FROM device_values
    WHERE created_at >= NOW() - INTERVAL '2 minutes'
    GROUP BY device_id, tag, minute_bucket
    ON CONFLICT (device_id, tag, minute_bucket)
    DO UPDATE SET avg_value = EXCLUDED.avg_value
  `);
  } catch (err) {
    console.error("❌ DB Error:", err.message);
    throw err;
  }
};