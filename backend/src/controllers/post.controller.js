import asyncHandler from "express-async-handler";
import { getAuth } from "@clerk/express";
import mongoose from "mongoose";

import cloudinary from "../config/cloudinary.js";
import User from "../models/user.model.js";
import Post from "../models/post.model.js";
import Notification from "../models/notification.model.js";
import Comment from "../models/comment.model.js";

// get posts (latest)
export const getPosts = asyncHandler(async (req, res) => {
  const posts = await Post.find()
    .sort({ createdAt: -1 })
    .populate("user", "username firstName lastName profilePicture")
    .populate({
      path: "comments",
      populate: {
        path: "user",
        select: "username firstName lastName profilePicture",
      },
    });
  res.status(200).json({ posts });
});

// get post
export const getPost = asyncHandler(async (req, res) => {
  const { postId } = req.params;
  const post = await Post.findById(postId)
    .populate("user", "username firstName lastName profilePicture")
    .populate({
      path: "comments",
      populate: {
        path: "user",
        select: "username firstName lastName profilePicture",
      },
    });
  if (!post) {
    return res.status(404).json({ message: "Post not found" });
  }
  res.status(200).json({ post });
});

// get user posts
export const getUserPosts = asyncHandler(async (req, res) => {
  const { username } = req.params;
  const user = await User.findOne({ username });
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }
  const posts = await Post.find({ user: user._id })
    .sort({ createdAt: -1 })
    .populate("user", "username firstName lastName profilePicture")
    .populate({
      path: "comments",
      populate: {
        path: "user",
        select: "username firstName lastName profilePicture",
      },
    });
  res.status(200).json({ posts });
});

// create post with cloudinary upload
export const createPost = asyncHandler(async (req, res) => {
  const { userId } = getAuth(req);
  const { content } = req.body;
  const imageFile = req.file;

  const user = await User.findOne({ clerkId: userId });
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  if (!content && !imageFile) {
    return res
      .status(400)
      .json({ message: "Post content or image is required" });
  }

  let imageUrl = "";
  if (imageFile) {
    try {
      // 버퍼 데이터를 Base64 URI로 변환하여 Cloudinary에 업로드
      const base64Image = `data:${imageFile.mimetype};base64,${imageFile.buffer.toString("base64")}`;
      const uploadResult = await cloudinary.uploader.upload(base64Image, {
        folder: "twitter-posts",
        resource_type: "image",
        transformation: [
          { width: 800, height: 600, crop: "limit" },
          { quality: "auto" },
          { format: "auto" },
        ],
      });
      imageUrl = uploadResult.secure_url;
    } catch (error) {
      console.error("Error uploading image:", error);
      return res.status(400).json({ message: "Failed to upload image" });
    }
  }

  const post = await Post.create({
    user: user._id,
    content: content || "",
    image: imageUrl,
  });

  res.status(201).json({ post });
});

// post like / unlike with transaction
export const likePost = asyncHandler(async (req, res) => {
  const { userId } = getAuth(req);
  const user = await User.findOne({ clerkId: userId });
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const { postId } = req.params;

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // get post data in transaction session
    const post = await Post.findById(postId).session(session);
    if (!post) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({ message: "Post not found" });
    }

    const isLiked = post.likes.includes(user._id);

    if (isLiked) {
      // unlike
      post.likes.pull(user._id);
      await post.save({ session });

      await session.commitTransaction();
      session.endSession();
      return res.status(200).json({ message: "Post unliked successfully" });
    } else {
      // like
      post.likes.push(user._id);
      await post.save({ session });

      // notification
      if (user._id.toString() !== post.user.toString()) {
        await Notification.create(
          [
            {
              type: "like",
              from: user._id,
              to: post.user,
              post: post._id,
            },
          ],
          { session },
        );
      }

      await session.commitTransaction();
      session.endSession();
      return res.status(200).json({ message: "Post liked successfully" });
    }
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    throw error;
  }
});

// delete post (Cascade delete and transaction)
export const deletePost = asyncHandler(async (req, res) => {
  const { userId } = getAuth(req);
  const user = await User.findOne({ clerkId: userId });
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const { postId } = req.params;

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // get post data in transaction session
    const post = await Post.findById(postId).session(session);
    if (!post) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({ message: "Post not found" });
    }

    // check ownership
    if (post.user.toString() !== user._id.toString()) {
      await session.abortTransaction();
      session.endSession();
      return res.status(401).json({ message: "Unauthorized" });
    }

    // delete image from cloudinary
    if (post.image) {
      try {
        const imageId = post.image.split("/").pop().split(".")[0];
        await cloudinary.uploader.destroy(`twitter-posts/${imageId}`);
      } catch (error) {
        console.error("Error deleting image from Cloudinary:", error);
      }
    }

    // 1. delete all comments
    await Comment.deleteMany({ post: postId }, { session });

    // 2. delete all notifications
    await Notification.deleteMany({ post: postId }, { session });

    // 3. delete post
    await Post.deleteOne({ _id: postId }, { session });

    await session.commitTransaction();
    session.endSession();

    res.status(200).json({ message: "Post deleted successfully" });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    throw error;
  }
});

// 특정 유저가 좋아요(마음에 들어요) 한 게시물 목록 조회
export const getUserLikedPosts = asyncHandler(async (req, res) => {
  const { username } = req.params;
  const user = await User.findOne({ username });
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const posts = await Post.find({ likes: user._id })
    .sort({ createdAt: -1 })
    .populate("user", "username firstName lastName profilePicture")
    .populate({
      path: "comments",
      populate: {
        path: "user",
        select: "username firstName lastName profilePicture",
      },
    });

  res.status(200).json({ posts });
});
