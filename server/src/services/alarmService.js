import pool from "../config/db.js";

export const evaluateAlarms = async (
  deviceId,
  deviceName,
  data,
  io
) => {
  try {
    const rulesRes = await pool.query(
      `
      SELECT *
      FROM alarm_rules
      WHERE device_id = $1
        AND enabled = TRUE
      `,
      [deviceId]
    );
    const rules = rulesRes.rows;
    for (const rule of rules) {
      const tagData = data[rule.tag];
      if (!tagData) continue;
      const value = Number(tagData.value);
      if (isNaN(value)) continue;
      let triggered = false;
      // ================= HIGH =================
      if (
        rule.alarm_type === "HIGH" &&
        value > Number(rule.threshold)
      ) {
        triggered = true;
      }
      // ================= LOW =================
      if (
        rule.alarm_type === "LOW" &&
        value < Number(rule.threshold)
      ) {
        triggered = true;
      }
      // ================= SPIKE =================
      if (rule.alarm_type === "SPIKE") {
        const prevRes = await pool.query(
          `
          SELECT value
          FROM device_latest
          WHERE device_id = $1
            AND tag = $2
          `,
          [deviceId, rule.tag]
        );
        const prev = prevRes.rows[0]?.value;
        if (
          prev !== undefined &&
          Math.abs(value - prev)
          > Number(rule.threshold)
        ) {
          triggered = true;
        }
      }
      // ================= ACTIVE CHECK =================
      const activeRes = await pool.query(
        `
        SELECT *
        FROM active_alarms
        WHERE device_id = $1
          AND tag = $2
          AND alarm_type = $3
        `,
        [
          deviceId,
          rule.tag,
          rule.alarm_type
        ]
      );
      const active = activeRes.rows[0];
      // ================= CREATE =================
      if (triggered && !active) {
        const insertRes = await pool.query(
          `
          INSERT INTO alarm_history (
            device_id,
            tag,
            value,
            alarm_type,
            message
          )
          VALUES ($1,$2,$3,$4,$5)
          RETURNING *
          `,
          [
            deviceId,
            rule.tag,
            value,
            rule.alarm_type,
            `${rule.tag} ${rule.alarm_type} alarm`
          ]
        );
        const history = insertRes.rows[0];
        await pool.query(
          `
          INSERT INTO active_alarms (
            device_id,
            tag,
            alarm_type,
            alarm_history_id
          )
          VALUES ($1,$2,$3,$4)
          `,
          [
            deviceId,
            rule.tag,
            rule.alarm_type,
            history.id
          ]
        );
        try {
          io?.emit("alarm", {
            deviceName,
            ...history
          });
        } catch (err) {
          console.error(
            "Socket emit error:",
            err.message
          );
        }
      }

      // ================= CLEAR =================
      if (!triggered && active) {
        await pool.query(
          `
          UPDATE alarm_history
          SET
            status = 'CLEARED',
            cleared_at = NOW()
          WHERE id = $1
          `,
          [active.alarm_history_id]
        );
        await pool.query(
          `
          DELETE FROM active_alarms
          WHERE id = $1
          `,
          [active.id]
        );
      }
    }
  } catch (err) {
    console.error("Evaluate alarms error:",err.message);
  }
};