import express from "express";
import * as controller from "../controllers/plantController.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.post("/", authMiddleware, controller.createPlant);
router.get("/", authMiddleware, controller.getPlants);
router.put("/:id", authMiddleware, controller.updatePlant);
router.delete("/:id", authMiddleware, controller.deletePlant);

export default router;