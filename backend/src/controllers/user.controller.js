import mongoose from "mongoose";
import asyncHandler from "express-async-handler";
import { getAuth, createClerkClient } from "@clerk/express";
import ENV from "../config/env.js";

const clerkClient = createClerkClient({
  publishableKey: ENV.CLERK_PUBLISHABLE_KEY,
  secretKey: ENV.CLERK_SECRET_KEY,
});

import User from "../models/user.model.js";
import Notification from "../models/notification.model.js";

// look for specific user profile
export const getUserProfile = asyncHandler(async (req, res) => {
  const { username } = req.params;
  const user = await User.findOne({ username });
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }
  res.json({ user });
});

// update profile
export const updateProfile = asyncHandler(async (req, res) => {
  const { userId } = getAuth(req);
  const user = await User.findOneAndUpdate({ clerkId: userId }, req.body, {
    new: true,
  });
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }
  res.status(200).json({ user });
});

//  sync User
export const syncUser = asyncHandler(async (req, res) => {
  try {
    const { userId } = getAuth(req);
    const existingUser = await User.findOne({ clerkId: userId });
    if (existingUser) {
      return res
        .status(200)
        .json({ user: existingUser, message: "User already exists" });
    }
    const clerkUser = await clerkClient.users.getUser(userId);
    const userData = {
      clerkId: userId,
      email: clerkUser.emailAddresses[0].emailAddress,
      firstName: clerkUser.firstName || "",
      lastName: clerkUser.lastName || "",
      username: clerkUser.emailAddresses[0].emailAddress.split("@")[0],
      profilePicture: clerkUser.imageUrl || "",
    };
    const user = await User.create(userData);
    res.status(200).json({ user, message: "User synced successfully" });
  } catch (error) {
    console.error("SyncUser Error:", error);
    res.status(500).json({
      message: "Failed to sync user due to server error",
      error: error.message || String(error),
      stack: error.stack,
    });
  }
});

// get current user
export const getCurrentUser = asyncHandler(async (req, res) => {
  const { userId } = getAuth(req);
  const user = await User.findOne({ clerkId: userId })
    .populate("following", "username firstName lastName profilePicture email")
    .populate("followers", "username firstName lastName profilePicture email");
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }
  res.status(200).json({ user });
});

// follow / unfollow
export const followUser = asyncHandler(async (req, res) => {
  const { userId } = getAuth(req);
  const { targetUserId } = req.params;

  const currentUser = await User.findOne({ clerkId: userId });
  if (!currentUser) {
    return res.status(404).json({ message: "Current user not found" });
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    let targetUser;
    if (mongoose.Types.ObjectId.isValid(targetUserId)) {
      targetUser = await User.findById(targetUserId).session(session);
    } else {
      targetUser = await User.findOne({ clerkId: targetUserId }).session(
        session,
      );
    }

    if (!targetUser) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({ message: "Target user not found" });
    }

    if (currentUser._id.toString() === targetUser._id.toString()) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ message: "You cannot follow yourself" });
    }

    // in transaction session, re-find current user to ensure consistency
    const currentDbUser = await User.findById(currentUser._id).session(session);

    const isFollowing = currentDbUser.following.some(
      (id) => id.toString() === targetUser._id.toString(),
    );

    if (isFollowing) {
      // unfollow
      currentDbUser.following = currentDbUser.following.filter(
        (id) => id.toString() !== targetUser._id.toString(),
      );
      targetUser.followers = targetUser.followers.filter(
        (id) => id.toString() !== currentDbUser._id.toString(),
      );
      await Promise.all([
        currentDbUser.save({ session }),
        targetUser.save({ session }),
      ]);

      await session.commitTransaction();
      session.endSession();

      res.status(200).json({ message: "User unfollowed successfully" });
    } else {
      // follow
      currentDbUser.following.push(targetUser._id);
      targetUser.followers.push(currentDbUser._id);
      await Promise.all([
        currentDbUser.save({ session }),
        targetUser.save({ session }),
      ]);

      // notification
      await Notification.create(
        [
          {
            from: currentDbUser._id,
            to: targetUser._id,
            type: "follow",
            message: `User ${currentDbUser.firstName} ${currentDbUser.lastName} followed you`,
          },
        ],
        { session },
      );

      await session.commitTransaction();
      session.endSession();
      res.status(200).json({ message: "User followed successfully" });
    }
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    throw error;
  }
});

// search Users (username, firstName, lastName, email search)
export const searchUsers = asyncHandler(async (req, res) => {
  const { q } = req.query;
  if (!q) {
    return res.status(200).json({ users: [] });
  }

  // if search string starts with @, remove @ for DB matching
  let searchPattern = q.trim();
  if (searchPattern.startsWith("@")) {
    searchPattern = searchPattern.slice(1);
  }

  // escape special characters in regular expression (especially for periods, etc. to match whole characters)
  const escapedPattern = searchPattern.replace(
    /[-\/\\^$*+?.()|[\]{}]/g,
    "\\$&",
  );

  const users = await User.find({
    $or: [
      { username: { $regex: escapedPattern, $options: "i" } },
      { firstName: { $regex: escapedPattern, $options: "i" } },
      { lastName: { $regex: escapedPattern, $options: "i" } },
      { email: { $regex: escapedPattern, $options: "i" } },
    ],
  }).limit(10);
  res.status(200).json({ users });
});

// get users by IDs (batch request)
export const getUsersByIds = asyncHandler(async (req, res) => {
  const { ids } = req.body;
  if (!ids || !Array.isArray(ids)) {
    return res.status(400).json({ message: "Invalid user IDs" });
  }
  const users = await User.find({ _id: { $in: ids } }).select(
    "username firstName lastName profilePicture email"
  );
  res.status(200).json({ users });
});
