import pool from "../config/dbConfig.js";

// Brings an existing database up to date with schema.sql. Safe to run on every start.
export const migrate = async () => {
  try {
    await pool.query("ALTER TABLE categories ADD COLUMN parentId INT NULL AFTER description");
    console.log("Migration: added categories.parentId");
  } catch (error) {
    if (error.code !== "ER_DUP_FIELDNAME") console.error("Migration failed:", error.message);
  }
};
