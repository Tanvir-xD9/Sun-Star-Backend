import pool from "../config/dbConfig.js";
import slugify from "slugify";

/**
 * Generate unique product slug
 */
const generateProductSlug = async (title, currentId = null) => {
  const baseSlug = slugify(title, {
    lower: true,
    strict: true,
    trim: true,
  });

  let slug = baseSlug;
  let count = 1;

  while (true) {
    const query = currentId
      ? "SELECT id FROM products WHERE slug = ? AND id != ? LIMIT 1"
      : "SELECT id FROM products WHERE slug = ? LIMIT 1";
    const params = currentId ? [slug, currentId] : [slug];

    const [rows] = await pool.query(query, params);
    if (rows.length === 0) break;

    slug = `${baseSlug}-${count}`;
    count++;
  }

  return slug;
};

const formatProductRow = (row, images = []) => ({
  id: row.id,
  title: row.title,
  slug: row.slug,
  sku: row.sku,
  description: row.description,
  price: row.price,
  discountPrice: row.discountPrice,
  stock: row.stock,
  thumbnail: row.thumbnail,
  isFeatured: Boolean(row.isFeatured),
  isActive: Boolean(row.isActive),
  categoryId: row.categoryId,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
  category: row.catId
    ? { id: row.catId, name: row.catName, slug: row.catSlug }
    : null,
  images,
});

const fetchProductWithRelations = async (id) => {
  const [rows] = await pool.query(
    `SELECT p.*, c.id AS catId, c.name AS catName, c.slug AS catSlug
     FROM products p
     LEFT JOIN categories c ON p.categoryId = c.id
     WHERE p.id = ? LIMIT 1`,
    [id],
  );
  if (rows.length === 0) return null;

  const [imgRows] = await pool.query(
    "SELECT id, url, productId, createdAt FROM product_images WHERE productId = ? ORDER BY id ASC",
    [id],
  );

  return formatProductRow(rows[0], imgRows);
};

/**
 * Create Product
 */
export const createProduct = async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const {
      title,
      description,
      price,
      discountPrice,
      stock,
      categoryId,
      isFeatured,
      isActive,
      sku,
    } = req.body;

    if (!title || price === undefined || price === null) {
      return res.status(400).json({
        success: false,
        message: "Title and price are required.",
      });
    }

    const slug = await generateProductSlug(title);

    let thumbnail = null;
    let imagesUrls = [];

    if (req.files && req.files.length > 0) {
      thumbnail = `/uploads/news/${req.files[0].filename}`;
      imagesUrls = req.files.map((file) => `/uploads/news/${file.filename}`);
    } else if (req.file) {
      thumbnail = `/uploads/news/${req.file.filename}`;
      imagesUrls = [thumbnail];
    }

    await connection.beginTransaction();

    const [result] = await connection.query(
      `INSERT INTO products
        (title, slug, sku, description, price, discountPrice, stock, categoryId, isFeatured, isActive, thumbnail)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title,
        slug,
        sku || null,
        description || null,
        parseFloat(price),
        discountPrice ? parseFloat(discountPrice) : null,
        stock ? parseInt(stock, 10) : 0,
        categoryId ? parseInt(categoryId, 10) : null,
        isFeatured === "true" || isFeatured === true ? 1 : 0,
        isActive === undefined ? 1 : isActive === "true" || isActive === true ? 1 : 0,
        thumbnail,
      ],
    );

    const productId = result.insertId;

    if (imagesUrls.length > 0) {
      const imageValues = imagesUrls.map((url) => [url, productId]);
      await connection.query(
        "INSERT INTO product_images (url, productId) VALUES ?",
        [imageValues],
      );
    }

    await connection.commit();

    const product = await fetchProductWithRelations(productId);

    return res.status(201).json({
      success: true,
      data: product,
    });
  } catch (error) {
    await connection.rollback();
    console.error("Create Product Error:", error);
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Product slug or SKU already exists.",
      });
    }
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  } finally {
    connection.release();
  }
};

/**
 * Get Products (Public / Paginated / Search / Filter)
 */
export const getProducts = async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 12;
    const search = req.query.search || "";
    const categoryId = req.query.categoryId;
    const isFeatured = req.query.isFeatured;
    const minPrice = req.query.minPrice;
    const maxPrice = req.query.maxPrice;
    const skip = (page - 1) * limit;

    const conditions = [];
    const params = [];

    if (search) {
      conditions.push("(p.title LIKE ? OR p.description LIKE ?)");
      params.push(`%${search}%`, `%${search}%`);
    }
    if (categoryId) {
      // A category's page also lists its sub-categories' products.
      conditions.push(
        "p.categoryId IN (WITH RECURSIVE tree AS (SELECT id FROM categories WHERE id = ? UNION ALL SELECT c.id FROM categories c JOIN tree ON c.parentId = tree.id) SELECT id FROM tree)",
      );
      params.push(Number(categoryId));
    }
    if (isFeatured !== undefined) {
      conditions.push("p.isFeatured = ?");
      params.push(isFeatured === "true" ? 1 : 0);
    }
    if (minPrice) {
      conditions.push("p.price >= ?");
      params.push(parseFloat(minPrice));
    }
    if (maxPrice) {
      conditions.push("p.price <= ?");
      params.push(parseFloat(maxPrice));
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const [productRows] = await pool.query(
      `SELECT p.*, c.id AS catId, c.name AS catName, c.slug AS catSlug
       FROM products p
       LEFT JOIN categories c ON p.categoryId = c.id
       ${whereClause}
       ORDER BY p.createdAt DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, skip],
    );

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM products p ${whereClause}`,
      params,
    );
    const total = Number(countRows[0]?.total || 0);

    let imagesByProduct = {};
    if (productRows.length > 0) {
      const productIds = productRows.map((p) => p.id);
      const [imgRows] = await pool.query(
        "SELECT id, url, productId, createdAt FROM product_images WHERE productId IN (?) ORDER BY id ASC",
        [productIds],
      );
      for (const img of imgRows) {
        if (!imagesByProduct[img.productId]) {
          imagesByProduct[img.productId] = [];
        }
        imagesByProduct[img.productId].push(img);
      }
    }

    const products = productRows.map((row) =>
      formatProductRow(row, imagesByProduct[row.id] || []),
    );

    return res.status(200).json({
      success: true,
      data: {
        products,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get Products Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

/**
 * Get Single Product by Slug or ID
 */
export const getProductBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    const isNumeric = !isNaN(Number(slug));

    const query = isNumeric
      ? `SELECT p.*, c.id AS catId, c.name AS catName, c.slug AS catSlug
         FROM products p
         LEFT JOIN categories c ON p.categoryId = c.id
         WHERE p.slug = ? OR p.id = ? LIMIT 1`
      : `SELECT p.*, c.id AS catId, c.name AS catName, c.slug AS catSlug
         FROM products p
         LEFT JOIN categories c ON p.categoryId = c.id
         WHERE p.slug = ? LIMIT 1`;

    const params = isNumeric ? [slug, Number(slug)] : [slug];
    const [rows] = await pool.query(query, params);

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const [imgRows] = await pool.query(
      "SELECT id, url, productId, createdAt FROM product_images WHERE productId = ? ORDER BY id ASC",
      [rows[0].id],
    );

    const product = formatProductRow(rows[0], imgRows);

    return res.status(200).json({
      success: true,
      data: product,
    });
  } catch (error) {
    console.error("Get Product Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

/**
 * Update Product
 */
export const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const productId = Number(id);
    const {
      title,
      description,
      price,
      discountPrice,
      stock,
      categoryId,
      isFeatured,
      isActive,
      sku,
    } = req.body;

    const [existingRows] = await pool.query(
      "SELECT id FROM products WHERE id = ? LIMIT 1",
      [productId],
    );

    if (existingRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const fields = [];
    const values = [];

    if (title !== undefined) {
      fields.push("title = ?");
      values.push(title);
    }
    if (description !== undefined) {
      fields.push("description = ?");
      values.push(description);
    }
    if (price !== undefined) {
      fields.push("price = ?");
      values.push(parseFloat(price));
    }
    if (discountPrice !== undefined) {
      fields.push("discountPrice = ?");
      values.push(discountPrice ? parseFloat(discountPrice) : null);
    }
    if (stock !== undefined) {
      fields.push("stock = ?");
      values.push(parseInt(stock, 10));
    }
    if (categoryId !== undefined) {
      fields.push("categoryId = ?");
      values.push(categoryId ? parseInt(categoryId, 10) : null);
    }
    if (isFeatured !== undefined) {
      fields.push("isFeatured = ?");
      values.push(isFeatured === "true" || isFeatured === true ? 1 : 0);
    }
    if (isActive !== undefined) {
      fields.push("isActive = ?");
      values.push(isActive === "true" || isActive === true ? 1 : 0);
    }
    if (sku !== undefined) {
      fields.push("sku = ?");
      values.push(sku || null);
    }

    // New photos picked while editing replace the product's whole gallery.
    const newImages = (req.files?.images || []).map(
      (file) => `/uploads/news/${file.filename}`,
    );

    if (req.file) {
      fields.push("thumbnail = ?");
      values.push(`/uploads/news/${req.file.filename}`);
    } else if (req.files) {
      if (newImages.length > 0) {
        fields.push("thumbnail = ?");
        values.push(newImages[0]);
      } else if (req.files.thumbnail && req.files.thumbnail[0]) {
        fields.push("thumbnail = ?");
        values.push(`/uploads/news/${req.files.thumbnail[0].filename}`);
      }
    }

    if (fields.length > 0) {
      values.push(productId);
      await pool.query(
        `UPDATE products SET ${fields.join(", ")} WHERE id = ?`,
        values,
      );
    }

    if (newImages.length > 0) {
      await pool.query("DELETE FROM product_images WHERE productId = ?", [
        productId,
      ]);
      await pool.query("INSERT INTO product_images (url, productId) VALUES ?", [
        newImages.map((url) => [url, productId]),
      ]);
    }

    const updated = await fetchProductWithRelations(productId);

    return res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    console.error("Update Product Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

/**
 * Delete Product
 */
export const deleteProduct = async (req, res) => {
  try {
    const productId = Number(req.params.id);
    await pool.query("DELETE FROM products WHERE id = ?", [productId]);

    return res.status(200).json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    console.error("Delete Product Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
