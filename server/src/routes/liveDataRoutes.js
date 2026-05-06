import express from "express";
import { ingestLiveData, ingestBatchLiveData } from "../controllers/liveDataController.js";

const router = express.Router();

router.post("/", ingestLiveData);
router.post("/batch", ingestBatchLiveData);

export default router;