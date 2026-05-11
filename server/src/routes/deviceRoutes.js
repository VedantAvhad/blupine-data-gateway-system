// routes/deviceRoutes.js

import express from "express";
import * as controller from "../controllers/deviceController.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.get("/poller-config", controller.getPollerConfig);
router.get("/health", authMiddleware, controller.getDeviceHealth);

router.post("/", authMiddleware, controller.createDevice);
router.get("/", authMiddleware, controller.getDevices);
router.put("/:id", authMiddleware, controller.updateDevice);
router.delete("/:id", authMiddleware, controller.deleteDevice);


export default router;