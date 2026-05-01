import express from "express";
import { ingestLiveData } from "../controllers/liveDataController.js";

const router = express.Router();

router.post("/", ingestLiveData);

export default router;