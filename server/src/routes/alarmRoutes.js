import express from "express";
import pool from "../config/db.js";

const router = express.Router();

// ================= GET RULES =================
router.get("/rules", async (req, res) => {
  try {

    const result = await pool.query(`
      SELECT *
      FROM alarm_rules
      ORDER BY id DESC
    `);

    res.json({
      success: true,
      data: result.rows
    });

  } catch (err) {

    console.error(
      "Get alarm rules error:",
      err.message
    );

    res.status(500).json({
      success: false,
      message: "Failed to fetch alarm rules"
    });

  }
});

// ================= CREATE RULE =================
router.post("/rules", async (req, res) => {
  try {

    const {
      device_id,
      tag,
      alarm_type,
      threshold
    } = req.body;

    // ================= VALIDATION =================
    if (
      !device_id ||
      !tag ||
      !alarm_type ||
      threshold === undefined
    ) {

      return res.status(400).json({
        success: false,
        message: "Missing required fields"
      });

    }

    if (
      !["HIGH", "LOW", "SPIKE"]
        .includes(alarm_type)
    ) {

      return res.status(400).json({
        success: false,
        message: "Invalid alarm type"
      });

    }

    if (isNaN(Number(threshold))) {

      return res.status(400).json({
        success: false,
        message: "Invalid threshold"
      });

    }

    const result = await pool.query(
      `
      INSERT INTO alarm_rules (
        device_id,
        tag,
        alarm_type,
        threshold
      )
      VALUES ($1,$2,$3,$4)
      RETURNING *
      `,
      [
        device_id,
        tag.trim(),
        alarm_type,
        threshold
      ]
    );

    res.json({
      success: true,
      data: result.rows[0]
    });

  } catch (err) {

    console.error(
      "Create alarm rule error:",
      err.message
    );

    res.status(500).json({
      success: false,
      message: "Failed to create alarm rule"
    });

  }
});

// ================= ACTIVE =================
router.get("/active", async (req, res) => {
  try {

    const result = await pool.query(`
      SELECT
        ah.*,
        d.name AS device_name
      FROM alarm_history ah
      JOIN devices d
        ON ah.device_id = d.id
      WHERE ah.status = 'ACTIVE'
      ORDER BY ah.created_at DESC
    `);

    res.json({
      success: true,
      data: result.rows
    });

  } catch (err) {

    console.error(
      "Get active alarms error:",
      err.message
    );

    res.status(500).json({
      success: false,
      message: "Failed to fetch active alarms"
    });

  }
});

// ================= HISTORY =================
router.get("/history", async (req, res) => {
  try {

    const result = await pool.query(`
      SELECT
        ah.*,
        d.name AS device_name
      FROM alarm_history ah
      JOIN devices d
        ON ah.device_id = d.id
      ORDER BY ah.created_at DESC
      LIMIT 500
    `);

    res.json({
      success: true,
      data: result.rows
    });

  } catch (err) {

    console.error(
      "Get alarm history error:",
      err.message
    );

    res.status(500).json({
      success: false,
      message: "Failed to fetch alarm history"
    });

  }
});

// ================= ACK =================
router.post("/ack/:id", async (req, res) => {
  try {

    if (!req.user?.id) {

      return res.status(401).json({
        success: false,
        message: "Unauthorized"
      });

    }

    const result = await pool.query(
      `
      UPDATE alarm_history
      SET
        acknowledged = TRUE,
        acknowledged_by = $2,
        acknowledged_at = NOW()
      WHERE id = $1
      AND acknowledged = FALSE
      RETURNING *
      `,
      [
        req.params.id,
        req.user.id
      ]
    );

    if (result.rows.length === 0) {

      return res.status(404).json({
        success: false,
        message: "Alarm not found or already acknowledged"
      });

    }

    res.json({
      success: true,
      data: result.rows[0]
    });

  } catch (err) {

    console.error(
      "Acknowledge alarm error:",
      err.message
    );

    res.status(500).json({
      success: false,
      message: "Failed to acknowledge alarm"
    });

  }
});

export default router;