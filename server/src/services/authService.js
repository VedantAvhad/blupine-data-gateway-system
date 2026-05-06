// services/authService.js

import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import pool from "../config/db.js";

const JWT_SECRET = process.env.JWT_SECRET || "secret";


// =============================
// REGISTER
// =============================
export const registerUserService = async ({ username, email, password }) => {
  // =============================
  // VALIDATION
  // =============================
  if (!username || !email || !password) {
    throw new Error("All fields are required");
  }

  const cleanUsername = username.trim();
  const cleanEmail = email.trim().toLowerCase();

  // =============================
  // CHECK EXISTING USER
  // =============================
  let existing;
  try {
    existing = await pool.query(
      "SELECT id FROM users WHERE email = $1",
      [cleanEmail]
    );
  } catch (err) {
    console.error("❌ DB Error (check user):", err.message);
    throw err;
  }

  if (existing.rows.length > 0) {
    throw new Error("User already exists");
  }

  // =============================
  // DETERMINE ROLE (FIRST USER = ADMIN)
  // =============================
  let role = "USER";

  try {
    const countRes = await pool.query(`SELECT COUNT(*) FROM users`);
    const userCount = Number(countRes.rows[0].count);

    if (userCount === 0) {
      role = "ADMIN"; // 🔥 first user
    }
  } catch (err) {
    console.error("❌ DB Error (count users):", err.message);
    throw err;
  }

  // =============================
  // HASH PASSWORD
  // =============================
  const hashedPassword = await bcrypt.hash(password, 10);

  // =============================
  // INSERT USER
  // =============================
  let result;
  try {
    result = await pool.query(
      `INSERT INTO users (username, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, username, email, role`,
      [cleanUsername, cleanEmail, hashedPassword, role]
    );
  } catch (err) {
    console.error("❌ DB Error (insert user):", err.message);
    throw err;
  }

  return result.rows[0];
};


// =============================
// LOGIN
// =============================
export const loginUserService = async ({ email, password }) => {
  if (!email || !password) {
    throw new Error("Email and password required");
  }

  let result;
  try {
    result = await pool.query(
      "SELECT * FROM users WHERE email=$1",
      [email.trim()]
    );
  } catch (err) {
    console.error("❌ DB Error:", err.message);
    throw err;
  }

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

  let result;
  try {
    result = await pool.query(
      "SELECT id FROM users WHERE email=$1",
      [email.trim()]
    );
  } catch (err) {
    console.error("❌ DB Error:", err.message);
    throw err;
  }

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

  let result;
  try {
    result = await pool.query(
      "UPDATE users SET password_hash=$1 WHERE id=$2",
      [hashedPassword, userId]
    );
  } catch (err) {
    console.error("❌ DB Error:", err.message);
    throw err;
  }

  return { success: true };
};

// =============================
// GET ALL USERS
// =============================
export const getAllUsersService = async () => {
  let result;
  try {
    result = await pool.query(
      "SELECT id, username, email, role FROM users ORDER BY id DESC"
    );
  } catch (err) {
    console.error("❌ DB Error:", err.message);
    throw err;
  }
  return result.rows;
};


// =============================
// GET USER BY ID
// =============================
export const getUserByIdService = async (id) => {
  let result;
  try {
    result = await pool.query(
    "SELECT id, username, email, role FROM users WHERE id=$1",
    [id]
  );
  } catch (err) {
    console.error("❌ DB Error:", err.message);
    throw err;
  }

  return result.rows[0];
};


// =============================
// UPDATE USER
// =============================
export const updateUserService = async (id, data) => {
  const { username, email, role } = data;

  let result;
  try {
    result = await pool.query(
      `UPDATE users
       SET username=$1, email=$2, role=$3
     WHERE id=$4
     RETURNING id, username, email, role`,
    [username, email, role, id]
  );
  } catch (err) {
    console.error("❌ DB Error:", err.message);
    throw err;
  }

  return result.rows[0];
};


// =============================
// DELETE USER
// =============================
export const deleteUserService = async (id) => {
  let result;
  try {
    result = await pool.query("DELETE FROM users WHERE id=$1 RETURNING *", [id]);
  } catch (err) {
    console.error("❌ DB Error:", err.message);
    throw err;
  }

  if (result.rows.length === 0) return null;

  return { message: "User deleted", data: result.rows[0] };
};