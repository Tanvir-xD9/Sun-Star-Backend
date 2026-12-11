import pool from "../config/dbConfig.js";

/**
 * Create Video
 */
export const createVideo = async (req, res) => {
  try {
    const { title, youtubeUrl } = req.body;

    const [result] = await pool.query(
      "INSERT INTO videos (title, youtubeUrl) VALUES (?, ?)",
      [title, youtubeUrl],
    );

    const [rows] = await pool.query("SELECT * FROM videos WHERE id = ?", [
      result.insertId,
    ]);

    return res.status(201).json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Get All Videos
 */
export const getVideos = async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const search = req.query.search || "";
    const skip = (page - 1) * limit;

    const whereClause = search ? "WHERE title LIKE ?" : "";
    const params = search ? [`%${search}%`] : [];

    const [videos] = await pool.query(
      `SELECT * FROM videos ${whereClause} ORDER BY createdAt DESC LIMIT ? OFFSET ?`,
      [...params, limit, skip],
    );

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM videos ${whereClause}`,
      params,
    );
    const total = Number(countRows[0]?.total || 0);

    return res.status(200).json({
      success: true,
      data: {
        data: videos,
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
      message: "Failed to fetch videos.",
    });
  }
};

/**
 * Get Single Video
 */
export const getVideoById = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [rows] = await pool.query("SELECT * FROM videos WHERE id = ?", [id]);

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Video not found.",
      });
    }

    return res.json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Update Video
 */
export const updateVideo = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { title, youtubeUrl } = req.body;

    await pool.query(
      "UPDATE videos SET title = ?, youtubeUrl = ? WHERE id = ?",
      [title, youtubeUrl, id],
    );

    const [rows] = await pool.query("SELECT * FROM videos WHERE id = ?", [id]);

    return res.json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Delete Video
 */
export const deleteVideo = async (req, res) => {
  try {
    const id = Number(req.params.id);
    await pool.query("DELETE FROM videos WHERE id = ?", [id]);

    return res.json({
      success: true,
      message: "Video deleted successfully.",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
