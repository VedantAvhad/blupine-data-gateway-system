import express from "express";
import * as controller from "../controllers/modelController.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.post("/", authMiddleware, controller.createModel);
router.get("/:makeId", authMiddleware, controller.getModels);
router.put("/:id", authMiddleware, controller.updateModel);
router.delete("/:id", authMiddleware, controller.deleteModel);

export default router;