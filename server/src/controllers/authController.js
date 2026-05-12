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
    console.error("Register Error:", err.message);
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
    console.error("Login Error:", err.message);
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
    console.error("Get User Error:", err.message); 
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
    console.error("Get All Users Error:", err.message);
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
    console.error("Get User By ID Error:", err.message);
    return res.status(500).json({
      success: false,
      error: "Failed to fetch user"
    });
  }
};


// =============================
// UPDATE USER (ADMIN)
// =============================
export const updateUser = async (req, res) => {
  try {
    const targetUserId = Number(req.params.id);
    if (isNaN(targetUserId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user id"
      });
    }
    const currentUser = req.user;

    // 🚫 prevent self-edit
    if (currentUser.id === targetUserId) {
      return res.status(400).json({
        success: false,
        message: "You cannot edit your own account"
      });
    }

    // 🔍 get target user
    const targetUser = await getUserByIdService(targetUserId);

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // 🚫 prevent editing other admins
    if (targetUser.role === "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "You cannot edit another admin"
      });
    }

    const updatedUser = await updateUserService(
      targetUserId,
      req.body
    );

    return res.json({
      success: true,
      message: "User updated successfully",
      user: updatedUser
    });

  } catch (err) {
    console.error("❌ Update User Error:", err.message);

    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};


// =============================
// DELETE USER (ADMIN)
// =============================
export const deleteUser = async (req, res) => {
  try {
    const targetUserId = Number(req.params.id);
    if (isNaN(targetUserId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user id"
      });
    }
    const currentUser = req.user;

    // 🚫 prevent self-delete
    if (currentUser.id === targetUserId) {
      return res.status(400).json({
        success: false,
        message: "You cannot delete your own account"
      });
    }

    // 🔍 get target user
    const targetUser = await getUserByIdService(targetUserId);

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    // 🚫 prevent deleting other admins
    if (targetUser.role === "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "You cannot delete another admin"
      });
    }

    await deleteUserService(targetUserId);

    return res.json({
      success: true,
      message: "User deleted successfully"
    });

  } catch (err) {
    console.error("❌ Delete User Error:", err.message);

    return res.status(500).json({
      success: false,
      message: "Internal server error"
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
    console.error("Verify User for Reset Error:", err.message);
    return res.status(400).json({
      success: false,
      error: "Failed to verify user for password reset"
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
    console.error("Reset Password Error:", err.message);
    return res.status(400).json({
      success: false,
      error: "Failed to reset password"
    });
  }
};