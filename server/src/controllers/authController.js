// controllers/authController.js

import {
  registerUserService,
  loginUserService,
  verifyUserForResetService,
  resetPasswordService,
  getAllUsersService,
  getUserByIdService,
  updateUserService,
  deleteUserService
} from "../services/authService.js";


// =============================
// REGISTER
// =============================
export const registerUser = async (req, res) => {
  try {
    const data = await registerUserService(req.body);

    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      user: data
    });

  } catch (err) {
    return res.status(400).json({
      success: false,
      error: err.message
    });
  }
};


// =============================
// LOGIN
// =============================
export const loginUser = async (req, res) => {
  try {
    const data = await loginUserService(req.body);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      ...data
    });

  } catch (err) {
    return res.status(401).json({
      success: false,
      error: err.message
    });
  }
};


// =============================
// GET CURRENT USER
// =============================
export const getUser = async (req, res) => {
  try {
    const { id, email, role } = req.user;

    return res.json({
      success: true,
      user: { id, email, role }
    });

  } catch (err) {
    return res.status(500).json({
      success: false,
      error: "Failed to fetch user"
    });
  }
};


// =============================
// GET ALL USERS (ADMIN)
// =============================
export const getAllUsers = async (req, res) => {
  try {
    const users = await getAllUsersService();

    return res.json({
      success: true,
      users
    });

  } catch (err) {
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};


// =============================
// GET USER BY ID (ADMIN)
// =============================
export const getUserById = async (req, res) => {
  try {
    const user = await getUserByIdService(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: "User not found"
      });
    }

    return res.json({
      success: true,
      user
    });

  } catch (err) {
    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
};


// =============================
// UPDATE USER (ADMIN)
// =============================
export const updateUser = async (req, res) => {
  try {
    const updatedUser = await updateUserService(
      req.params.id,
      req.body
    );

    return res.json({
      success: true,
      message: "User updated successfully",
      user: updatedUser
    });

  } catch (err) {
    return res.status(400).json({
      success: false,
      error: err.message
    });
  }
};


// =============================
// DELETE USER (ADMIN)
// =============================
export const deleteUser = async (req, res) => {
  try {
    await deleteUserService(req.params.id);

    return res.json({
      success: true,
      message: "User deleted successfully"
    });

  } catch (err) {
    return res.status(400).json({
      success: false,
      error: err.message
    });
  }
};


// =============================
// FORGOT PASSWORD - VERIFY
// =============================
export const verifyUserForReset = async (req, res) => {
  try {
    const data = await verifyUserForResetService(req.body);

    return res.json({
      success: true,
      message: "Verification successful",
      ...data
    });

  } catch (err) {
    return res.status(400).json({
      success: false,
      error: err.message
    });
  }
};


// =============================
// FORGOT PASSWORD - RESET
// =============================
export const resetPassword = async (req, res) => {
  try {
    await resetPasswordService(
      req.params.userId,
      req.body
    );

    return res.json({
      success: true,
      message: "Password updated successfully"
    });

  } catch (err) {
    return res.status(400).json({
      success: false,
      error: err.message
    });
  }
};