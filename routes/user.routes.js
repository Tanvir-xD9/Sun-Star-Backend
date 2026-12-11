import express from "express";
import {
  createUser,
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
} from "../controllers/user.controller.js";
import { verifyToken } from "../middlewares/verifyToken.js";
import { authorize } from "../middlewares/authorize.js";
const router = express.Router();

router.use(verifyToken);
router.use(authorize("ADMIN"));

router.get("/users", getUsers);
router.get("/getUser/:id", getUserById);
router.post("/createUsers", createUser);
router.put("/updateUsers/:id", updateUser);
router.delete("/deleteUsers/:id", deleteUser);

export default router;
