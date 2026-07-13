import asyncHandler from "express-async-handler";
import { getAuth } from "@clerk/express";
import mongoose from "mongoose";

import Comment from "../models/comment.model.js";
import User from "../models/user.model.js";
import Post from "../models/post.model.js";
import Notification from "../models/notification.model.js";

// only get comments API (no transaction)
export const getComments = asyncHandler(async (req, res) => {
  const { postId } = req.params;
  if (!postId) {
    return res.status(400).json({ message: "Post ID is required" });
  }

  // fetch comments
  const comments = await Comment.find({ post: postId })
    .sort({ createdAt: -1 })
    .populate("user", "username firstName lastName profilePicture");

  res.status(200).json({ comments });
});

// create comment API (transaction)
export const createComment = asyncHandler(async (req, res) => {
  const { postId } = req.params;
  const { content } = req.body;
  const { userId } = getAuth(req);

  // 1. validate params
  if (!content || !content.trim() || !postId) {
    return res
      .status(400)
      .json({ message: "Content and post ID are required" });
  }

  // 2. get user info
  const user = await User.findOne({ clerkId: userId });
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  // 3. create transaction session
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // 4. get post in transaction session
    const post = await Post.findById(postId).session(session);
    if (!post) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({ message: "Post not found" });
    }

    // 5. create comment in session
    const [comment] = await Comment.create(
      [
        {
          post: postId,
          user: user._id,
          content: content.trim(),
        },
      ],
      { session },
    );

    // 6. add comment to post
    post.comments.push(comment._id);
    await post.save({ session });

    // 7. create notification if comment on someone's post
    if (user._id.toString() !== post.user.toString()) {
      await Notification.create(
        [
          {
            type: "comment",
            from: user._id,
            to: post.user,
            post: postId,
            comment: comment._id,
          },
        ],
        { session },
      );
    }

    // 8. commit transaction and end session
    await session.commitTransaction();
    session.endSession();
    res.status(201).json({ comment });
  } catch (error) {
    // abort transaction and end session
    await session.abortTransaction();
    session.endSession();
    throw error;
  }
});

// delete comment API (transaction)
export const deleteComment = asyncHandler(async (req, res) => {
  const { userId } = getAuth(req);
  const { commentId } = req.params;

  // 1. get user info
  const user = await User.findOne({ clerkId: userId });
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  // 2. create transaction session
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // 3. get comment in transaction session
    const comment = await Comment.findById(commentId).session(session);
    if (!comment) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({ message: "Comment not found" });
    }

    // 4. check authorization (if comment is user's comment)
    if (comment.user.toString() !== user._id.toString()) {
      await session.abortTransaction();
      session.endSession();
      return res.status(403).json({ message: "Unauthorized" });
    }

    // 5. delete comment in session
    await Comment.findByIdAndDelete(commentId, { session });

    // 6. remove comment from post in session
    await Post.updateOne(
      { _id: comment.post },
      { $pull: { comments: commentId } },
      { session },
    );

    // 7. commit transaction and end session
    await session.commitTransaction();
    session.endSession();

    res.status(200).json({ message: "Comment deleted" });
  } catch (error) {
    // abort transaction and end session
    await session.abortTransaction();
    session.endSession();
    throw error;
  }
});

// 특정 유저가 작성한 모든 댓글(답글) 목록 조회
export const getUserComments = asyncHandler(async (req, res) => {
  const { username } = req.params;
  const user = await User.findOne({ username });
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const comments = await Comment.find({ user: user._id })
    .sort({ createdAt: -1 })
    .populate({
      path: "post",
      select: "content user createdAt",
      populate: {
        path: "user",
        select: "username firstName lastName profilePicture"
      }
    })
    .populate("user", "username firstName lastName profilePicture");

  res.status(200).json({ comments });
});
