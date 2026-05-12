import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import http from "http";
import { Server } from "socket.io";

import pool from "./config/db.js"; // 🔥 REQUIRED (you missed this)
import { initAllTables } from "./config/initTables.js";

// 🔥 NEW: aggregation service
import { runDailyAggregation } from "./services/aggregationService.js";

// ROUTES
import authRoutes from "./routes/authRoutes.js";
import deviceConfigRoutes from "./routes/deviceConfigRoutes.js";
import deviceRoutes from "./routes/deviceRoutes.js";
import plantRoutes from "./routes/plantRoutes.js";
import modelRoutes from "./routes/modelRoutes.js";
import treeRoutes from "./routes/treeRoutes.js";
import liveDataRoutes from "./routes/liveDataRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";
import pollerRoutes from "./routes/pollerRoutes.js";
import alarmRoutes from "./routes/alarmRoutes.js";

// MIDDLEWARE
import { authMiddleware } from "./middlewares/authMiddleware.js";

dotenv.config();

// ================= INIT =================
await initAllTables();

const app = express();

// ================= BACKGROUND JOBS =================

// 🔥 CLEANUP RAW DATA
setInterval(async () => {
  try {
    await pool.query(`
      DELETE FROM device_values
      WHERE created_at < NOW() - INTERVAL '30 days'
    `);

    console.log("🧹 Raw data cleaned");
  } catch (err) {
    console.error("Cleanup error:", err.message);
  }
}, 60 * 60 * 1000); // every 1 hour

// 🔥 CLEANUP DAILY DATA
setInterval(async () => {
  try {
    await pool.query(`
      DELETE FROM device_values_day
      WHERE day_bucket
      < NOW() - INTERVAL '5 years'
    `);
    console.log(
      "🧹 Daily data cleaned"
    );
  } catch (err) {
    console.error(
      "Daily cleanup error:",
      err.message
    );
  }
}, 24 * 60 * 60 * 1000);

// 🔥 DAILY AGGREGATION
setInterval(async () => {

  try {

    await runDailyAggregation();

    console.log(
      "📊 Daily aggregation updated"
    );

  } catch (err) {

    console.error(
      "Daily aggregation error:",
      err.message
    );

  }

}, 60 * 60 * 1000);

setInterval(async () => {
  try {
    await pool.query(`
      UPDATE device_health
      SET status =
        CASE
          WHEN NOW() - last_seen
            > INTERVAL '15 seconds'
          THEN 'OFFLINE'
          WHEN NOW() - last_seen
            > INTERVAL '5 seconds'
          THEN 'STALE'
          ELSE 'ONLINE'
        END,
        updated_at = NOW()
    `);
  } catch (err) {
    console.error(
      "Health monitor error:",
      err.message
    );
  }
}, 5000);

setInterval(async () => {
  try {
    await pool.query(`
      UPDATE poller_heartbeat
      SET status =
        CASE
          WHEN NOW() - last_seen
            > INTERVAL '30 seconds'
          THEN 'OFFLINE'
          ELSE 'ONLINE'
        END,
        updated_at = NOW()
    `);
  } catch (err) {
    console.error(
      "Poller monitor error:",
      err.message
    );
  }
}, 10000);


// ================= MIDDLEWARES =================
app.use(cors());
app.use(express.json({limit: "5mb"}));

// ================= HEALTH =================
app.get("/", (req, res) => {
  res.json({
    success: true,
    status: "ONLINE",
    timestamp: new Date()
  });
});

// ================= ROUTES =================

// 🔓 PUBLIC
app.use("/api/auth", authRoutes);

// 🔐 PROTECTED
app.use("/api/config", authMiddleware, deviceConfigRoutes);
app.use("/api/devices", authMiddleware, deviceRoutes);
app.use("/api/plants", authMiddleware, plantRoutes);
app.use("/api/models", authMiddleware, modelRoutes);
app.use("/api/tree", authMiddleware, treeRoutes);

// 🔌 MACHINE (NO AUTH)
app.use("/api/live-data", liveDataRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/poller", pollerRoutes);
app.use("/api/alarms", authMiddleware, alarmRoutes);

// 📤 UPLOAD
app.use("/api/upload", uploadRoutes);

// ================= GLOBAL ERROR HANDLER =================
app.use((err, req, res, next) => {
  console.error("❌ Server Error:", err);
  res.status(500).json({
    success: false,
    message: process.env.NODE_ENV === "production"? "Internal Server Error" : err.message
  });
});

// ================= SOCKET + SERVER =================
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
  },
});

// 🔥 make io accessible everywhere (via req.app.get("io"))
app.set("io", io);

// ================= SOCKET EVENTS =================
io.on("connection", (socket) => {
  console.log("⚡ Client connected:", socket.id);

  socket.on("disconnect", () => {
    console.log("❌ Client disconnected:", socket.id);
  });
});

// ================= START =================
const PORT = process.env.PORT || 5000;
let shuttingDown = false;

const gracefulShutdown = async () => {

  if (shuttingDown) return;

  shuttingDown = true;

  console.log("🛑 Graceful shutdown...");

  server.close(async () => {

    try {

      await pool.end();

      console.log("✅ DB pool closed");

      process.exit(0);

    } catch (err) {

      console.error(
        "Shutdown error:",
        err.message
      );

      process.exit(1);
    }
  });
};

process.on(
  "SIGINT",
  gracefulShutdown
);

process.on(
  "SIGTERM",
  gracefulShutdown
);

process.on(
  "unhandledRejection",
  (reason) => {

    console.error(
      "Unhandled Rejection:",
      reason
    );

  }
);

process.on(
  "uncaughtException",
  (err) => {

    console.error(
      "Uncaught Exception:",
      err
    );

  }
);

server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});