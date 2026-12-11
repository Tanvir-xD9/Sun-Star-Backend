import express from "express";
import {
  createVideo,
  getVideos,
  getVideoById,
  updateVideo,
  deleteVideo,
} from "../controllers/video.controller.js";
import { verifyToken } from "../middlewares/verifyToken.js";
const router = express.Router();
router.post("/createVideo", createVideo);
router.get("/getVideos", getVideos);
router.get("/getVideo/:id", getVideoById);
router.put("/updateVideo/:id", updateVideo);
router.delete("/deleteVideo/:id", deleteVideo);

export default router;
