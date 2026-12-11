import express from "express";
import {
  createProduct,
  getProducts,
  getProductBySlug,
  updateProduct,
  deleteProduct,
} from "../controllers/product.controller.js";
import upload from "../middlewares/upload.js";
import { verifyToken } from "../middlewares/verifyToken.js";
import { authorize } from "../middlewares/authorize.js";

const router = express.Router();

// Public routes
router.get("/", getProducts);
router.get("/:slug", getProductBySlug);

// Protected Admin / Moderator routes
router.post(
  "/",
  verifyToken,
  authorize("ADMIN", "MODERATOR"),
  upload.array("images", 5),
  createProduct,
);

router.put(
  "/:id",
  verifyToken,
  authorize("ADMIN", "MODERATOR"),
  upload.fields([
    { name: "images", maxCount: 5 },
    { name: "thumbnail", maxCount: 1 },
  ]),
  updateProduct,
);

router.delete(
  "/:id",
  verifyToken,
  authorize("ADMIN", "MODERATOR"),
  deleteProduct,
);

export default router;
