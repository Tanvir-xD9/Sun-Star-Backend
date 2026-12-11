import pool from "../config/dbConfig.js";
import argon2 from "argon2";
import {
  generateAccessToken,
  generateRefreshToken,
  setRefreshTokenCookie,
  saveRefreshToken,
} from "./token.controller.js";

export const registerUser = async (req, res) => {
  try {
    const { name, userName, password, contact, role = "ADMIN" } = req.body;

    if (!name || !userName || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, userName, and password are required.",
      });
    }

    const [existingRows] = await pool.query(
      "SELECT id FROM users WHERE userName = ? LIMIT 1",
      [userName],
    );

    if (existingRows.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Username already exists.",
      });
    }

    const hashedPassword = await argon2.hash(password);
    const validRole = "ADMIN";

    const [result] = await pool.query(
      "INSERT INTO users (name, userName, password, contact, role, isActive) VALUES (?, ?, ?, ?, ?, 1)",
      [name, userName, hashedPassword, contact || null, validRole],
    );

    const [userRows] = await pool.query(
      "SELECT id, name, userName, role, contact, isActive, createdAt FROM users WHERE id = ?",
      [result.insertId],
    );

    const user = userRows[0];
    if (user) user.isActive = Boolean(user.isActive);

    return res.status(201).json({
      success: true,
      message: "Account created successfully.",
      user,
    });
  } catch (error) {
    console.error("Error in register controller", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const loginUser = async (req, res) => {
  try {
    const { userName, password } = req.body;

    const [rows] = await pool.query(
      "SELECT id, name, userName, password, role, isActive FROM users WHERE userName = ? LIMIT 1",
      [userName],
    );

    const user = rows[0];

    if (!user) {
      return res.status(400).json({ error: "Invalid username or password" });
    }

    const isPasswordCorrect = await argon2.verify(user.password, password);

    if (!isPasswordCorrect) {
      return res.status(400).json({ error: "Invalid username or password" });
    }

    if (!user.isActive) {
      return res.status(403).json({ error: "Account is disabled" });
    }

    if (user.role !== "ADMIN") {
      return res
        .status(403)
        .json({ error: "Access denied. Only administrators can log in." });
    }

    const refreshToken = generateRefreshToken(
      user.id,
      user.userName,
      user.name,
      user.role,
    );

    await saveRefreshToken(user.id, refreshToken);

    setRefreshTokenCookie(res, refreshToken);

    return res.status(200).json({
      id: user.id,
      userName: user.userName,
      name: user.name,
      role: user.role,

      [process.env.ACCESS_TOKEN_KEY]: generateAccessToken(
        user.id,
        user.userName,
        user.name,
        user.role,
      ),
    });
  } catch (error) {
    console.log("Error in login controller", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const logoutUser = async (req, res) => {
  try {
    const token = req.cookies[process.env.REFRESH_TOKEN_KEY];

    if (token) {
      await pool.query("DELETE FROM refresh_tokens WHERE token = ?", [token]);
    }

    res.clearCookie(process.env.REFRESH_TOKEN_KEY, {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
    });

    return res.status(200).json({
      message: "Logged out successfully",
    });
  } catch (error) {
    console.log("Error in logout controller", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
