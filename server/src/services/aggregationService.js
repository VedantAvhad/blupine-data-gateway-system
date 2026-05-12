import pool from "../config/db.js";

// ================= DAILY AGGREGATION =================
export const runDailyAggregation = async () => {
  try {
    await pool.query(`
      SET LOCAL statement_timeout = '5min'
    `);
    await pool.query(`
      INSERT INTO device_values_day (
        device_id,
        tag,
        day_bucket,
        avg_value,
        min_value,
        max_value
      )
      SELECT
        device_id,
        tag,
        date_trunc(
          'day',
          created_at
        )::date AS day_bucket,
        AVG(value),
        MIN(value),
        MAX(value)
      FROM device_values
      WHERE created_at
      >= NOW() - INTERVAL '2 days'
      GROUP BY
        device_id,
        tag,
        day_bucket
      ON CONFLICT (
        device_id,
        tag,
        day_bucket
      )
      DO UPDATE SET
        avg_value = EXCLUDED.avg_value,
        min_value = EXCLUDED.min_value,
        max_value = EXCLUDED.max_value
    `);
  } catch (err) {
    console.error(
      "❌ Daily aggregation error:",
      err.message
    );
    throw err;
  }
};