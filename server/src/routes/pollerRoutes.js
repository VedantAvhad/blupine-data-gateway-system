import express from "express";
import pool from "../config/db.js";

const router = express.Router();

router.post("/heartbeat", async (req, res) => {

  try {

    const {
      pollerName,
      status,
      lastError
    } = req.body;

    if (!pollerName) {
        return res.status(400).json({
            success: false,
            message: "pollerName required"
        });
    }

    await pool.query(

      `
      INSERT INTO poller_heartbeat (
        poller_name,
        status,
        last_seen,
        last_error,
        updated_at
      )

      VALUES (
        $1,
        $2,
        NOW(),
        $3,
        NOW()
      )

      ON CONFLICT (poller_name)

      DO UPDATE SET
        status = EXCLUDED.status,
        last_seen = NOW(),
        last_error = EXCLUDED.last_error,
        updated_at = NOW()
      `,

      [
        pollerName,
        status || "ONLINE",
        lastError || null
      ]

    );

    res.json({
      success: true
    });

  } catch (err) {

    console.error(
      "Poller heartbeat error:",
      err.message
    );

    res.status(500).json({
      message: err.message
    });

  }

});

export default router;