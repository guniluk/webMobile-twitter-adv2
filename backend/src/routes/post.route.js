import express from "express";
import { protectRoute } from "../middleware/auth.middleware.js";
import {
  getPosts,
  getPost,
  getUserPosts,
  createPost,
  deletePost,
  likePost,
  getUserLikedPosts,
} from "../controllers/post.controller.js";
import upload from "../middleware/upload.middleware.js";

const router = express.Router();

//public routes
router.get("/", getPosts);
router.get("/:postId", getPost);
router.get("/user/:username", getUserPosts);
router.get("/user/:username/liked", getUserLikedPosts);

//protected routes
router.post("/", protectRoute, upload.single("image"), createPost);
router.post("/:postId/like", protectRoute, likePost);
router.delete("/:postId", protectRoute, deletePost);

export default router;
