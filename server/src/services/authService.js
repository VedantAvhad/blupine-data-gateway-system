// services/authService.js
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import pool from "../config/db.js";

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET missing");
}
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "1d";
// ================= REGISTER =================
export const registerUserService = async ({username,email,password}) => {
  if (!username || !email || !password) {
    throw new Error("All fields are required");
  }
  if (password.length < 6) {
    throw new Error("Password must be at least 6 characters");
  }
  const cleanUsername = username.trim();
  const cleanEmail = email.trim().toLowerCase();

  try {
    const existing = await pool.query(
      "SELECT id FROM users WHERE email=$1",
      [cleanEmail]
    );
    if (existing.rows.length > 0) {
      throw new Error("User already exists");
    }
    let role = "USER";
    const countRes = await pool.query(
      "SELECT COUNT(*) FROM users"
    );
    if (Number(countRes.rows[0].count) === 0) {
      role = "ADMIN";
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `
      INSERT INTO users (
        username,
        email,
        password_hash,
        role
      )
      VALUES ($1,$2,$3,$4)

      RETURNING
        id,
        username,
        email,
        role
      `,
      [
        cleanUsername,
        cleanEmail,
        hashedPassword,
        role
      ]
    );
    return result.rows[0];
  } catch (err) {
    console.error("❌ Register user error:", err.message);
    throw err;
  }
};


// ================= LOGIN =================
export const loginUserService = async ({email,password}) => {
  if (!email || !password) {
    throw new Error("Email and password required");
  }
  try {
    const result = await pool.query(
      "SELECT * FROM users WHERE email=$1",
      [email.trim().toLowerCase()]
    );
    const user = result.rows[0];
    if (!user) {
      throw new Error("Invalid credentials");
    }
    const isMatch = await bcrypt.compare(
      password,
      user.password_hash
    );
    if (!isMatch) {
      throw new Error("Invalid credentials");
    }
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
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
  } catch (err) {
    console.error("❌ Login error:", err.message);
    throw err;
  }
};

// ================= VERIFY RESET =================
export const verifyUserForResetService = async ({email}) => {
  if (!email) {
    throw new Error("Email is required");
  }
  try {
    const result = await pool.query(
      "SELECT id FROM users WHERE email=$1",
      [email.trim().toLowerCase()]
    );
    const user = result.rows[0];
    if (!user) {
      throw new Error("User not found");
    }
    return {
      userId: user.id
    };
  } catch (err) {
    console.error("❌ Verify reset error:", err.message);
    throw err;
  }
};

// ================= RESET PASSWORD =================
export const resetPasswordService = async (userId,{ password }) => {
  if (!password) {
    throw new Error("Password is required");
  }
  if (password.length < 6) {
    throw new Error("Password must be at least 6 characters");
  }
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    await pool.query(
      `
      UPDATE users
      SET password_hash=$1
      WHERE id=$2
      `,
      [hashedPassword, userId]
    );
    return { success: true };
  } catch (err) {
    console.error("❌ Reset password error:", err.message);
    throw err;
  }
};

// ================= GET ALL USERS =================
export const getAllUsersService = async () => {
  try {
    const result = await pool.query(
      `
      SELECT
        id,
        username,
        email,
        role
      FROM users
      ORDER BY id DESC
      `
    );
    return result.rows;
  } catch (err) {
    console.error("❌ Get users error:", err.message);
    throw err;
  }
};

// ================= GET USER BY ID =================
export const getUserByIdService = async (id) => {
  try {
    const result = await pool.query(
      `
      SELECT
        id,
        username,
        email,
        role
      FROM users
      WHERE id=$1
      `,
      [id]
    );
    return result.rows[0];
  } catch (err) {
    console.error("❌ Get user error:", err.message);
    throw err;
  }
};

// ================= UPDATE USER =================
export const updateUserService = async (id, data) => {
  const username = data.username?.trim();
  const email = data.email?.trim().toLowerCase();
  const role = data.role;
  try {
    const result = await pool.query(
      `
      UPDATE users
      SET
        username=$1,
        email=$2,
        role=$3
      WHERE id=$4

      RETURNING
        id,
        username,
        email,
        role
      `,
      [username, email, role, id]
    );
    return result.rows[0];
  } catch (err) {
    console.error("❌ Update user error:", err.message);
    throw err;
  }
};

// ================= DELETE USER =================
export const deleteUserService = async (id) => {
  try {
    const result = await pool.query(
      `
      DELETE FROM users
      WHERE id=$1
      RETURNING *
      `,
      [id]
    );
    if (result.rows.length === 0) {
      return null;
    }
    return {
      message: "User deleted",
      data: result.rows[0]
    };
  } catch (err) {
    console.error("❌ Delete user error:", err.message);
    throw err;
  }
};