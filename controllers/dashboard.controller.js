import pool from "../config/dbConfig.js";

const formatProductRow = (row) => ({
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
});

export const getDashboard = async (req, res) => {
  try {
    const [
      [productStatsRows],
      [catStatsRows],
      [latestRows],
      [topRows],
    ] = await Promise.all([
      pool.query(
        `SELECT
          COUNT(*) AS totalProducts,
          SUM(CASE WHEN isActive = 1 THEN 1 ELSE 0 END) AS activeProducts,
          SUM(CASE WHEN isFeatured = 1 THEN 1 ELSE 0 END) AS featuredProducts,
          COALESCE(SUM(stock), 0) AS totalStock
         FROM products`,
      ),
      pool.query(
        "SELECT COUNT(*) AS totalCategories FROM categories WHERE isActive = 1",
      ),
      pool.query(
        `SELECT p.*, c.id AS catId, c.name AS catName, c.slug AS catSlug
         FROM products p
         LEFT JOIN categories c ON p.categoryId = c.id
         ORDER BY p.createdAt DESC
         LIMIT 8`,
      ),
      pool.query(
        `SELECT p.*, c.id AS catId, c.name AS catName, c.slug AS catSlug
         FROM products p
         LEFT JOIN categories c ON p.categoryId = c.id
         ORDER BY p.isFeatured DESC, p.createdAt DESC
         LIMIT 5`,
      ),
    ]);

    const stats = productStatsRows[0] || {};
    const totalProducts = Number(stats.totalProducts || 0);
    const activeProducts = Number(stats.activeProducts || 0);
    const featuredProducts = Number(stats.featuredProducts || 0);
    const totalStock = Number(stats.totalStock || 0);
    const totalCategories = Number(catStatsRows[0]?.totalCategories || 0);

    const latestProducts = latestRows.map(formatProductRow);
    const topProducts = topRows.map(formatProductRow);

    const weeklyVisitors = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - i);

      weeklyVisitors.push({
        day: date.toLocaleDateString("en-US", { weekday: "short" }),
        views: (i + 1) * 12 + Math.floor(Math.random() * 8),
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        cards: {
          totalProducts,
          activeProducts,
          featuredProducts,
          totalCategories,
          totalStock,
        },
        weeklyVisitors,
        latestProducts,
        mostPurchasedProducts: topProducts,
        latestNews: latestProducts,
        mostViewedNews: topProducts,
      },
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
