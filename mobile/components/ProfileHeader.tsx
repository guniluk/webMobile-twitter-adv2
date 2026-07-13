import React from "react";
import { View, Text, Image, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { UserAvatar } from "./UserAvatar";

interface ProfileHeaderProps {
  currentUser: any;
  onOpenEdit: () => void;
  activeTab: "posts" | "comments" | "likes";
  setActiveTab: (tab: "posts" | "comments" | "likes") => void;
  isDark: boolean;
}

export const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  currentUser,
  onOpenEdit,
  activeTab,
  setActiveTab,
  isDark,
}) => {
  const userAvatar =
    currentUser.profilePicture ||
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200";
  const bannerImage =
    currentUser.bannerImage ||
    "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600";
  const fullName = `${currentUser.firstName || ""} ${currentUser.lastName || ""}`;

  return (
    <View>
      {/* Banner Image */}
      <View className="relative h-32 bg-sky-200 dark:bg-sky-900">
        <Image
          source={{ uri: bannerImage }}
          className="w-full h-full"
          resizeMode="cover"
        />
      </View>

      {/* Profile Details Container */}
      <View className="px-4 pb-4 bg-white border-b dark:bg-slate-900 border-slate-200 dark:border-slate-800">
        {/* Avatar and Edit button row */}
        <View className="flex-row items-end justify-between mb-3 -mt-10">
          <View className="border-4 border-white rounded-full dark:border-slate-900">
            <UserAvatar uri={userAvatar} userId={currentUser._id} size={80} />
          </View>

          {/* Edit Profile Button */}
          <Pressable
            onPress={onOpenEdit}
            className="px-4 py-1.5 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 active:scale-95"
          >
            <Text className="text-xs font-bold text-slate-950 dark:text-white">
              Edit Profile
            </Text>
          </Pressable>
        </View>

        {/* User Names */}
        <Text className="text-xl font-bold text-slate-950 dark:text-white">
          {fullName}
        </Text>
        <Text className="mb-3 text-sm text-slate-500 dark:text-slate-400">
          @{currentUser.username}
        </Text>

        {/* Bio */}
        {currentUser.bio ? (
          <Text className="mb-3 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
            {currentUser.bio}
          </Text>
        ) : null}

        {/* Location & Join Date */}
        <View className="flex-row flex-wrap mb-3 gap-x-4 gap-y-1">
          {currentUser.location ? (
            <View className="flex-row items-center">
              <Ionicons
                name="location-outline"
                size={14}
                color={isDark ? "#64748b" : "#94a3b8"}
              />
              <Text className="ml-1 text-xs text-slate-550 dark:text-slate-400">
                {currentUser.location}
              </Text>
            </View>
          ) : null}
          <View className="flex-row items-center">
            <Ionicons
              name="calendar-outline"
              size={14}
              color={isDark ? "#64748b" : "#94a3b8"}
            />
            <Text className="ml-1 text-xs text-slate-550 dark:text-slate-400">
              {new Date(currentUser.createdAt).toLocaleDateString("ko-KR", {
                year: "numeric",
                month: "long",
              })}{" "}
              가입
            </Text>
          </View>
        </View>

        {/* Follows Info */}
        <View className="flex-row gap-4">
          <Text className="text-sm text-slate-500 dark:text-slate-400">
            <Text className="font-bold text-slate-950 dark:text-white">
              {currentUser.following ? currentUser.following.length : 0}
            </Text>{" "}
            팔로잉
          </Text>
          <Text className="text-sm text-slate-500 dark:text-slate-400">
            <Text className="font-bold text-slate-950 dark:text-white">
              {currentUser.followers ? currentUser.followers.length : 0}
            </Text>{" "}
            팔로워
          </Text>
        </View>
      </View>

      {/* Tab Selection */}
      <View className="flex-row bg-white border-b border-slate-200 dark:border-slate-800 dark:bg-slate-900">
        <Pressable
          onPress={() => setActiveTab("posts")}
          className={`flex-1 py-3 items-center ${activeTab === "posts" ? "border-b-2 border-sky-500" : ""}`}
        >
          <Text
            className={`text-sm ${activeTab === "posts" ? "font-bold text-slate-950 dark:text-white" : "font-semibold text-slate-500 dark:text-slate-400"}`}
          >
            Posts
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setActiveTab("comments")}
          className={`flex-1 py-3 items-center ${activeTab === "comments" ? "border-b-2 border-sky-500" : ""}`}
        >
          <Text
            className={`text-sm ${activeTab === "comments" ? "font-bold text-slate-950 dark:text-white" : "font-semibold text-slate-500 dark:text-slate-400"}`}
          >
            Comments
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setActiveTab("likes")}
          className={`flex-1 py-3 items-center ${activeTab === "likes" ? "border-b-2 border-sky-500" : ""}`}
        >
          <Text
            className={`text-sm ${activeTab === "likes" ? "font-bold text-slate-950 dark:text-white" : "font-semibold text-slate-500 dark:text-slate-400"}`}
          >
            Likes
          </Text>
        </Pressable>
      </View>
    </View>
  );
};
