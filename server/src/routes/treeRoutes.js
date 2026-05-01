import express from "express";
import { getTree } from "../controllers/treeController.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.get("/", authMiddleware, getTree);

export default router;