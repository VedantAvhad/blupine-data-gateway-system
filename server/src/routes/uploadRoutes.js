import express from "express";
import { uploadRegisters } from "../controllers/uploadController.js";
import { upload } from "../middlewares/uploadMiddleware.js";
import { authMiddleware } from "../middlewares/authMiddleware.js";
import { requireRole } from "../middlewares/roleMiddleware.js";

const router = express.Router();

router.post(
  "/registers",
  authMiddleware,
  requireRole("ADMIN"),
  upload.single("file"),
  uploadRegisters
);

export default router;