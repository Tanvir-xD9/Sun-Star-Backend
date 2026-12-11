import pool from "../config/dbConfig.js";
import jwt from "jsonwebtoken";
import crypto from "crypto";

export const generateAccessToken = (id, userName, name, role) => {
  return jwt.sign(
    {
      id,
      userName,
      name,
      role,
    },
    process.env.JWT_KEY,
    {
      expiresIn: process.env.ACCESS_TOKEN_EXPIRY,
    },
  );
};

export const generateRefreshToken = (id, userName, name, role) => {
  return jwt.sign(
    {
      id,
      userName,
      name,
      role,
      jti: crypto.randomUUID(),
    },
    process.env.JWT_KEY,
    {
      expiresIn: process.env.REFRESH_TOKEN_EXPIRY,
    },
  );
};

export const setRefreshTokenCookie = (res, token) => {
  res.cookie(process.env.REFRESH_TOKEN_KEY, token, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    maxAge: parseInt(process.env.REFRESH_TOKEN_EXPIRY_MS),
  });
};

export const saveRefreshToken = async (userId, token) => {
  const expiresAt = new Date(
    Date.now() + parseInt(process.env.REFRESH_TOKEN_EXPIRY_MS),
  );

  await pool.query(
    "INSERT INTO refresh_tokens (token, userId, expiresAt) VALUES (?, ?, ?)",
    [token, userId, expiresAt],
  );
};

export const refreshToken = async (req, res) => {
  try {
    const token = req.cookies[process.env.REFRESH_TOKEN_KEY];

    if (!token) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_KEY);
    } catch (err) {
      return res.status(401).json({ error: "Invalid or expired token" });
    }

    const [tokenRows] = await pool.query(
      "SELECT id, token, userId FROM refresh_tokens WHERE token = ? LIMIT 1",
      [token],
    );

    if (tokenRows.length === 0) {
      return res.status(401).json({ error: "Invalid refresh token" });
    }

    const [userRows] = await pool.query(
      "SELECT id, userName, name, role, isActive FROM users WHERE id = ? LIMIT 1",
      [decoded.id],
    );
    const user = userRows[0];

    if (!user || !user.isActive || user.role !== "ADMIN") {
      return res.status(401).json({ error: "Unauthorized" });
    }

    await pool.query("DELETE FROM refresh_tokens WHERE token = ?", [token]);

    const newRefreshToken = generateRefreshToken(
      user.id,
      user.userName,
      user.name,
      user.role,
    );
    await saveRefreshToken(user.id, newRefreshToken);
    setRefreshTokenCookie(res, newRefreshToken);

    return res.status(200).json({
      [process.env.ACCESS_TOKEN_KEY]: generateAccessToken(
        user.id,
        user.userName,
        user.name,
        user.role,
      ),
    });
  } catch (error) {
    console.log("Error in refresh token controller", error);
    return res.status(401).json({ error: "Unauthorized" });
  }
};
