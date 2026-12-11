import { Router } from "express";
import authRoutes from "./auth.routes.js";
import categoryRoutes from "./category.routes.js";
import userRoutes from "./user.routes.js";
import videoRoutes from "./video.routes.js";
import dashboardRoutes from "./dashboard.routes.js";
import productRoutes from "./product.routes.js";
const router = Router();

router.use("/api/auth", authRoutes);
router.use("/api/users", userRoutes);
router.use("/api/category", categoryRoutes);
router.use("/api/videos", videoRoutes);
router.use("/api/dashboard", dashboardRoutes);
router.use("/api/products", productRoutes);

export default router;
