import express from "express";
import * as controller from "../controllers/deviceConfigController.js";

import { authMiddleware } from "../middlewares/authMiddleware.js";
import { requireRole } from "../middlewares/roleMiddleware.js";

const router = express.Router();

router.post("/device-types", controller.createDeviceType);
router.get("/device-types", controller.getDeviceTypes);
router.put("/device-types/:id", controller.updateDeviceType);
router.delete("/device-types/:id", controller.deleteDeviceType);
router.post("/assign-device-type", controller.assignDeviceType);

router.post("/makes", controller.createMake);
router.get("/makes/:deviceTypeId", controller.getMakes);
router.put("/makes/:id", controller.updateMake);
router.delete("/makes/:id", controller.deleteMake);

router.post("/registers", requireRole("ADMIN"), controller.createRegister);
router.get("/registers/:modelId", controller.getRegisters);
router.put("/registers/:id", requireRole("ADMIN"), controller.updateRegister);
router.delete("/registers/:id", requireRole("ADMIN"), controller.deleteRegister);

export default router;