import pool from "../config/dbConfig.js";

/**
 * Create Category
 */
export const createCategory = async (req, res) => {
  try {
    const { name, slug, description, isActive = true } = req.body;

    const slugRegex = /^[a-z0-9-]+$/;
    if (!slugRegex.test(slug)) {
      return res.status(400).json({
        success: false,
        message:
          "Slug can only contain lowercase letters, numbers, and hyphens.",
      });
    }

    const [result] = await pool.query(
      "INSERT INTO categories (name, slug, description, isActive) VALUES (?, ?, ?, ?)",
      [name, slug, description || null, isActive ? 1 : 0],
    );

    const [rows] = await pool.query("SELECT * FROM categories WHERE id = ?", [
      result.insertId,
    ]);
    const category = rows[0];
    if (category) category.isActive = Boolean(category.isActive);

    return res.status(201).json({
      success: true,
      data: category,
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Category name or slug already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getCategories = async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const search = req.query.search || "";
    const skip = (page - 1) * limit;

    const conditions = [];
    const params = [];

    if (req.query.all !== "true") {
      conditions.push("c.isActive = 1");
    }
    if (search) {
      conditions.push("c.name LIKE ?");
      params.push(`%${search}%`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const [catRows] = await pool.query(
      `SELECT c.*,
        (SELECT COUNT(*) FROM products p WHERE p.categoryId = c.id) AS productCount,
        (SELECT p2.thumbnail FROM products p2 WHERE p2.categoryId = c.id ORDER BY p2.id ASC LIMIT 1) AS firstThumbnail
       FROM categories c
       ${whereClause}
       ORDER BY c.createdAt DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, skip],
    );

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM categories c ${whereClause}`,
      params,
    );

    const categories = catRows.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      isActive: Boolean(c.isActive),
      createdAt: c.createdAt,
      updatedAt: c.updatedAt,
      _count: {
        products: Number(c.productCount || 0),
      },
      products: c.firstThumbnail ? [{ thumbnail: c.firstThumbnail }] : [],
    }));

    const total = Number(countRows[0]?.total || 0);

    return res.status(200).json({
      success: true,
      data: {
        data: categories,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch categories.",
    });
  }
};

/**
 * Get Single Category
 */
export const getCategoryById = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [rows] = await pool.query("SELECT * FROM categories WHERE id = ?", [
      id,
    ]);

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    const category = rows[0];
    category.isActive = Boolean(category.isActive);

    return res.json({
      success: true,
      data: category,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getCategoryBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    const [rows] = await pool.query("SELECT * FROM categories WHERE slug = ?", [
      slug,
    ]);

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Category not found.",
      });
    }

    const category = rows[0];
    category.isActive = Boolean(category.isActive);

    return res.json({
      success: true,
      data: category,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Update Category
 */
export const updateCategory = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { name, slug, description, isActive } = req.body;

    const slugRegex = /^[a-z0-9-]+$/;
    if (!slugRegex.test(slug)) {
      return res.status(400).json({
        success: false,
        message:
          "Slug can only contain lowercase letters, numbers, and hyphens.",
      });
    }

    await pool.query(
      "UPDATE categories SET name = ?, slug = ?, description = ?, isActive = ? WHERE id = ?",
      [name, slug, description || null, isActive ? 1 : 0, id],
    );

    const [rows] = await pool.query("SELECT * FROM categories WHERE id = ?", [
      id,
    ]);
    const category = rows[0];
    if (category) category.isActive = Boolean(category.isActive);

    return res.json({
      success: true,
      data: category,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Delete Category
 */
export const deleteCategory = async (req, res) => {
  try {
    const id = Number(req.params.id);

    const [rows] = await pool.query(
      `SELECT c.id,
        (SELECT COUNT(*) FROM products p WHERE p.categoryId = c.id) AS productCount
       FROM categories c WHERE c.id = ? LIMIT 1`,
      [id],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Category not found.",
      });
    }

    const productCount = Number(rows[0].productCount || 0);
    if (productCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete category. There are ${productCount} product(s) assigned to this category. Please reassign or delete the products first.`,
      });
    }

    await pool.query("DELETE FROM categories WHERE id = ?", [id]);

    return res.json({
      success: true,
      message: "Category deleted successfully.",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete category.",
    });
  }
};
