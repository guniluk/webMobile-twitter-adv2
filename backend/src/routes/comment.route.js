import express from "express";
import {
  getComments,
  createComment,
  deleteComment,
  getUserComments,
} from "../controllers/comment.controller.js";
import { protectRoute } from "../middleware/auth.middleware.js";

const router = express.Router();

// public route
router.get("/post/:postId", getComments);
router.get("/user/:username", getUserComments);

//protected routes
router.post("/post/:postId", protectRoute, createComment);
router.delete("/:commentId", protectRoute, deleteComment);

export default router;
