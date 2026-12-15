import express from "express";
import {
  createCategory,
  getCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
  getCategoryBySlug,
} from "../controllers/category.controller.js";
import { verifyToken } from "../middlewares/verifyToken.js";
import { authorize } from "../middlewares/authorize.js";
const router = express.Router();

router.post("/createCategory", verifyToken, authorize("ADMIN", "MODERATOR"), createCategory);
router.get("/getCategories", getCategories);
router.get("/getCategoryById/:id", getCategoryById);
router.get("/getCategoryBySlug/:slug", getCategoryBySlug);
router.put("/updateCategory/:id", verifyToken, authorize("ADMIN", "MODERATOR"), updateCategory);
router.delete("/deleteCategory/:id", verifyToken, authorize("ADMIN", "MODERATOR"), deleteCategory);

export default router;
