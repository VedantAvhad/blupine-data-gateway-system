// routes/authRoutes.js

import express from "express";
import {
  registerUser,
  loginUser,
  getUser,
  verifyUserForReset,
  resetPassword,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser
} from "../controllers/authController.js";

import { authMiddleware } from "../middlewares/authMiddleware.js";
import { requireRole } from "../middlewares/roleMiddleware.js";

const router = express.Router();

/* ===============================
   AUTH
=============================== */

// Register
router.post("/register", registerUser);

// Login
router.post("/login", loginUser);

// Current logged-in user
router.get("/me", authMiddleware, getUser);


/* ===============================
   FORGOT PASSWORD
=============================== */

router.post("/forgot-password/verify", verifyUserForReset);
router.post("/forgot-password/reset/:userId", resetPassword);


/* ===============================
   ADMIN (minimal)
=============================== */

// Get all users
router.get("/users", authMiddleware, requireRole("ADMIN"), getAllUsers);

// Get user by ID
router.get("/users/:id", authMiddleware, requireRole("ADMIN"), getUserById);

// Update user
router.put("/users/:id", authMiddleware, requireRole("ADMIN"), updateUser);

// Delete user
router.delete("/users/:id", authMiddleware, requireRole("ADMIN"), deleteUser);

export default router;