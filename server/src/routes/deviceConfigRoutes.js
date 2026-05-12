import express from "express";
import * as controller from "../controllers/deviceConfigController.js";

import { authMiddleware } from "../middlewares/authMiddleware.js";
import { requireRole } from "../middlewares/roleMiddleware.js";

const router = express.Router();

router.post("/device-types", authMiddleware, controller.createDeviceType);
router.get("/device-types", controller.getDeviceTypes);
router.put("/device-types/:id", authMiddleware, controller.updateDeviceType);
router.delete("/device-types/:id", authMiddleware, controller.deleteDeviceType);
router.post("/assign-device-type", authMiddleware, controller.assignDeviceType);

router.post("/makes", authMiddleware, controller.createMake);
router.get("/makes/:deviceTypeId", controller.getMakes);
router.put("/makes/:id", authMiddleware, controller.updateMake);
router.delete("/makes/:id", authMiddleware, controller.deleteMake);

router.post("/registers", authMiddleware, requireRole("ADMIN"), controller.createRegister);
router.get("/registers/:modelId", controller.getRegisters);
router.put("/registers/:id", authMiddleware, requireRole("ADMIN"), controller.updateRegister);
router.delete("/registers/:id", authMiddleware, requireRole("ADMIN"), controller.deleteRegister);

export default router;