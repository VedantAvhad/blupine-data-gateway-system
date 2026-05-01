import express from "express";
import { getAvgPerMinute } from "../controllers/analyticsController.js";

const router = express.Router();

router.get("/avg", getAvgPerMinute);

export default router;