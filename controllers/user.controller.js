import pool from "../config/dbConfig.js";
import argon2 from "argon2";

export const createUser = async (req, res) => {
  try {
    const {
      name,
      userName,
      password,
      contact,
      isActive = true,
    } = req.body;

    if (!name || !userName || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, username and password are required.",
      });
    }

    const role = "ADMIN";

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

    const [result] = await pool.query(
      "INSERT INTO users (name, userName, password, role, contact, isActive) VALUES (?, ?, ?, ?, ?, ?)",
      [name, userName, hashedPassword, role, contact || null, isActive ? 1 : 0],
    );

    const [rows] = await pool.query(
      "SELECT id, name, userName, role, contact, isActive, createdAt FROM users WHERE id = ?",
      [result.insertId],
    );
    const user = rows[0];
    if (user) user.isActive = Boolean(user.isActive);

    return res.status(201).json({
      success: true,
      data: user,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getUsers = async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const search = req.query.search || "";
    const skip = (page - 1) * limit;

    const whereClause = search
      ? "WHERE name LIKE ? OR userName LIKE ?"
      : "";
    const params = search ? [`%${search}%`, `%${search}%`] : [];

    const [rows] = await pool.query(
      `SELECT id, name, userName, role, contact, isActive, createdAt
       FROM users ${whereClause}
       ORDER BY createdAt DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, skip],
    );

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM users ${whereClause}`,
      params,
    );

    const users = rows.map((u) => ({ ...u, isActive: Boolean(u.isActive) }));
    const total = Number(countRows[0]?.total || 0);

    return res.status(200).json({
      success: true,
      data: users,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getUserById = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [rows] = await pool.query(
      "SELECT id, name, userName, role, contact, isActive, createdAt FROM users WHERE id = ?",
      [id],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const user = { ...rows[0], isActive: Boolean(rows[0].isActive) };

    return res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const updateUser = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const {
      name,
      userName,
      password,
      contact,
      isActive,
    } = req.body;
    const role = "ADMIN";

    const [existingRows] = await pool.query(
      "SELECT id FROM users WHERE id = ?",
      [id],
    );

    if (existingRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    if (password && password.trim() !== "") {
      const hashedPassword = await argon2.hash(password);
      await pool.query(
        "UPDATE users SET name = ?, userName = ?, password = ?, role = ?, contact = ?, isActive = ? WHERE id = ?",
        [name, userName, hashedPassword, role, contact || null, isActive ? 1 : 0, id],
      );
    } else {
      await pool.query(
        "UPDATE users SET name = ?, userName = ?, role = ?, contact = ?, isActive = ? WHERE id = ?",
        [name, userName, role, contact || null, isActive ? 1 : 0, id],
      );
    }

    const [rows] = await pool.query(
      "SELECT id, name, userName, role, contact, isActive, createdAt FROM users WHERE id = ?",
      [id],
    );
    const updatedUser = { ...rows[0], isActive: Boolean(rows[0].isActive) };

    return res.status(200).json({
      success: true,
      data: updatedUser,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const id = Number(req.params.id);

    const [existingRows] = await pool.query(
      "SELECT id FROM users WHERE id = ?",
      [id],
    );

    if (existingRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    await pool.query("DELETE FROM refresh_tokens WHERE userId = ?", [id]);
    await pool.query("DELETE FROM users WHERE id = ?", [id]);

    return res.status(200).json({
      success: true,
      message: "User deleted successfully.",
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
