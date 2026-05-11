import express from "express";
import pool from "../config/db.js";

const router = express.Router();

// ================= GET RULES =================
router.get("/rules", async (req, res) => {

  const result = await pool.query(`
    SELECT *
    FROM alarm_rules
    ORDER BY id DESC
  `);

  res.json({
    success: true,
    data: result.rows
  });

});

// ================= CREATE RULE =================
router.post("/rules", async (req, res) => {

  const {
    device_id,
    tag,
    alarm_type,
    threshold
  } = req.body;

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
      tag,
      alarm_type,
      threshold
    ]

  );

  res.json({
    success: true,
    data: result.rows[0]
  });

});

// ================= ACTIVE =================
router.get("/active", async (req, res) => {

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

});

// ================= HISTORY =================
router.get("/history", async (req, res) => {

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

});

// ================= ACK =================
router.post("/ack/:id", async (req, res) => {

  await pool.query(

    `
    UPDATE alarm_history

    SET
      acknowledged = TRUE,
      acknowledged_by = $2,
      acknowledged_at = NOW()

    WHERE id = $1
    `,

    [req.params.id, req.user?.id || null]

  );

  res.json({
    success: true
  });

});

export default router;