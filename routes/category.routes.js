import express from "express";
import {
  createCategory,
  getCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
  getCategoryBySlug,
} from "../controllers/category.controller.js";
const router = express.Router();

router.post("/createCategory", createCategory);
router.get("/getCategories", getCategories);
router.get("/getCategoryById/:id", getCategoryById);
router.get("/getCategoryBySlug/:slug", getCategoryBySlug);
router.put("/updateCategory/:id", updateCategory);
router.delete("/deleteCategory/:id", deleteCategory);

export default router;
