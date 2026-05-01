// services/authService.js

import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import pool from "../config/db.js";

const JWT_SECRET = process.env.JWT_SECRET || "secret";


// =============================
// REGISTER
// =============================
export const registerUserService = async ({ username, email, password }) => {
  if (!username || !email || !password) {
    throw new Error("All fields are required");
  }

  // check existing user
  const existing = await pool.query(
    "SELECT id FROM users WHERE email=$1",
    [email]
  );

  if (existing.rows.length > 0) {
    throw new Error("User already exists");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const result = await pool.query(
    `INSERT INTO users(username, email, password_hash)
     VALUES($1,$2,$3)
     RETURNING id, username, email, role`,
    [username.trim(), email.trim(), hashedPassword]
  );

  return result.rows[0];
};


// =============================
// LOGIN
// =============================
export const loginUserService = async ({ email, password }) => {
  if (!email || !password) {
    throw new Error("Email and password required");
  }

  const result = await pool.query(
    "SELECT * FROM users WHERE email=$1",
    [email.trim()]
  );

  const user = result.rows[0];

  if (!user) throw new Error("Invalid credentials");

  const isMatch = await bcrypt.compare(password, user.password_hash);

  if (!isMatch) throw new Error("Invalid credentials");

  const token = jwt.sign(
    {
      id: user.id,
      email: user.email,
      username: user.username,
      role: user.role
    },
    JWT_SECRET,
    { expiresIn: "1d" }
  );

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      username: user.username,
      role: user.role
    }
  };
};


// =============================
// FORGOT PASSWORD - VERIFY
// =============================
export const verifyUserForResetService = async ({ email }) => {
  if (!email) {
    throw new Error("Email is required");
  }

  const result = await pool.query(
    "SELECT id FROM users WHERE email=$1",
    [email.trim()]
  );

  const user = result.rows[0];

  if (!user) {
    throw new Error("User not found");
  }

  return { userId: user.id };
};


// =============================
// FORGOT PASSWORD - RESET
// =============================
export const resetPasswordService = async (userId, { password }) => {
  if (!password) {
    throw new Error("Password is required");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  await pool.query(
    "UPDATE users SET password_hash=$1 WHERE id=$2",
    [hashedPassword, userId]
  );

  return { success: true };
};

// =============================
// GET ALL USERS
// =============================
export const getAllUsersService = async () => {
  const result = await pool.query(
    "SELECT id, username, email, role FROM users ORDER BY id DESC"
  );
  return result.rows;
};


// =============================
// GET USER BY ID
// =============================
export const getUserByIdService = async (id) => {
  const result = await pool.query(
    "SELECT id, username, email, role FROM users WHERE id=$1",
    [id]
  );

  return result.rows[0];
};


// =============================
// UPDATE USER
// =============================
export const updateUserService = async (id, data) => {
  const { username, email, role } = data;

  const result = await pool.query(
    `UPDATE users
     SET username=$1, email=$2, role=$3
     WHERE id=$4
     RETURNING id, username, email, role`,
    [username, email, role, id]
  );

  return result.rows[0];
};


// =============================
// DELETE USER
// =============================
export const deleteUserService = async (id) => {
  await pool.query("DELETE FROM users WHERE id=$1", [id]);
};