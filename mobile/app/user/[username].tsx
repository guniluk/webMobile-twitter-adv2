import React from "react";
import { Text, View, Image, Pressable, ActivityIndicator } from "react-native";
import { useLocalSearchParams, useRouter, Href } from "expo-router";
import { useColorScheme } from "nativewind";
import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { UserAvatar } from "../../components/UserAvatar";

import {
  useUserProfile,
  useFollowUser,
  useCurrentUser,
} from "../../hooks/useUserProfile";
import { useUserPosts } from "../../hooks/usePosts";
import { PostLists } from "../../components/PostLists";

const UserProfile = () => {
  const { username } = useLocalSearchParams();
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  const { data: userProfile, isLoading: isProfileLoading } = useUserProfile(
    username as string,
  );
  const { data: currentUser, isLoading: isUserLoading } = useCurrentUser();
  const { data: userPosts = [], isLoading: isPostsLoading } = useUserPosts(
    username as string,
  );

  const followMutation = useFollowUser();

  const isMe = currentUser && currentUser.username === username;

  const isFollowing =
    currentUser &&
    Array.isArray(currentUser.following) &&
    userProfile &&
    currentUser.following.some((f: any) =>
      typeof f === "object" && f !== null
        ? f._id === userProfile._id
        : f === userProfile._id,
    );

  const handleFollowToggle = () => {
    if (!userProfile) return;

    followMutation.mutate(userProfile._id, {
      onSuccess: () => {
        if (!isFollowing) {
          // 팔로우한 경우 -> messages 화면으로 이동
          router.replace("/(tabs)/messages" as Href);
        } else {
          // 언팔로우한 경우 -> 홈 화면으로 이동
          router.replace("/(tabs)/home" as Href);
        }
      },
    });
  };

  if (isProfileLoading || isUserLoading) {
    return (
      <View className="items-center justify-center flex-1 bg-slate-50 dark:bg-slate-950">
        <ActivityIndicator size="large" color="#0ea5e9" />
      </View>
    );
  }

  if (!userProfile) {
    return (
      <View className="items-center justify-center flex-1 px-6 bg-slate-50 dark:bg-slate-950">
        <Ionicons name="alert-circle-outline" size={48} color="#ef4444" />
        <Text className="mt-4 text-lg font-bold text-center text-slate-900 dark:text-white">
          사용자를 찾을 수 없습니다.
        </Text>
        <Pressable
          onPress={() => router.back()}
          className="mt-6 px-6 py-2.5 bg-sky-500 rounded-full active:scale-95"
        >
          <Text className="text-sm font-bold text-white">뒤로 가기</Text>
        </Pressable>
      </View>
    );
  }

  const avatarUrl =
    userProfile.profilePicture ||
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200";
  const bannerUrl =
    userProfile.bannerImage ||
    "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600";
  const fullName =
    `${userProfile.firstName || ""} ${userProfile.lastName || ""}`.trim() ||
    userProfile.username;

  // 헤더 및 프로필 정보를 하나의 컴포넌트로 묶어 FlatList의 ListHeaderComponent에 대입 (중첩 스크롤 꼬임 방지)
  const ProfileHeader = () => (
    <View className="pb-4 bg-white border-b dark:bg-slate-900 border-slate-200 dark:border-slate-800">
      {/* Banner */}
      <View className="relative w-full h-32 bg-slate-200 dark:bg-slate-800">
        <Image source={{ uri: bannerUrl }} className="w-full h-full" />
        {/* Back Button Overlay */}
        <Pressable
          onPress={() => router.back()}
          className="absolute items-center justify-center rounded-full top-4 left-4 w-9 h-9 bg-black/40 active:scale-95"
        >
          <Ionicons name="arrow-back" size={20} color="white" />
        </Pressable>
      </View>

      {/* Avatar & Follow Button Row */}
      <View className="flex-row items-end justify-between px-4 mb-3 -mt-10">
        <View className="p-1 bg-white rounded-full dark:bg-slate-900">
          <UserAvatar
            uri={avatarUrl}
            userId={userProfile._id}
            size={80}
          />
        </View>

        {!isMe && (
          <Pressable
            onPress={handleFollowToggle}
            disabled={followMutation.isPending}
            className={`px-5 py-2 rounded-full border active:scale-95 flex-row items-center ${
              isFollowing
                ? "border-red-200 dark:border-red-950 bg-red-50/70 dark:bg-red-950/20"
                : "border-slate-950 bg-slate-950 dark:border-white dark:bg-white"
            }`}
          >
            {followMutation.isPending ? (
              <ActivityIndicator
                size="small"
                color={isFollowing ? "#ef4444" : isDark ? "#0f172a" : "#ffffff"}
                className="mr-1"
              />
            ) : (
              <Ionicons
                name={
                  isFollowing ? "person-remove-outline" : "person-add-outline"
                }
                size={14}
                color={isFollowing ? "#ef4444" : isDark ? "#0f172a" : "#ffffff"}
                style={{ marginRight: 4 }}
              />
            )}
            <Text
              className={`text-xs font-black ${
                isFollowing
                  ? "text-red-600 dark:text-red-400"
                  : "text-white dark:text-slate-950"
              }`}
            >
              {isFollowing ? "unfollow" : "follow"}
            </Text>
          </Pressable>
        )}
      </View>

      {/* Profile Details */}
      <View className="px-4">
        <Text className="text-xl font-black text-slate-950 dark:text-white">
          {fullName}
        </Text>
        <Text className="mb-2 text-sm text-slate-500 dark:text-slate-455">
          @{userProfile.username}
        </Text>

        {userProfile.bio ? (
          <Text className="mb-3 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
            {userProfile.bio}
          </Text>
        ) : null}

        {/* Location & Joined Info */}
        <View className="flex-row flex-wrap mb-3 gap-x-4 gap-y-1">
          {userProfile.location ? (
            <View className="flex-row items-center">
              <Ionicons name="location-outline" size={14} color="#64748b" />
              <Text className="ml-1 text-xs text-slate-500 dark:text-slate-400">
                {userProfile.location}
              </Text>
            </View>
          ) : null}
          <View className="flex-row items-center">
            <Ionicons name="calendar-outline" size={14} color="#64748b" />
            <Text className="ml-1 text-xs text-slate-500 dark:text-slate-400">
              Joined{" "}
              {userProfile.createdAt
                ? new Date(userProfile.createdAt).toLocaleDateString()
                : ""}
            </Text>
          </View>
        </View>

        {/* Follow Stats */}
        <View className="flex-row space-x-4">
          <View className="flex-row items-center">
            <Text className="text-sm font-bold text-slate-950 dark:text-white">
              {userProfile.following?.length || 0}
            </Text>
            <Text className="ml-1 text-xs text-slate-550 dark:text-slate-400">
              Following
            </Text>
          </View>
          <View className="flex-row items-center ml-3">
            <Text className="text-sm font-bold text-slate-950 dark:text-white">
              {userProfile.followers?.length || 0}
            </Text>
            <Text className="ml-1 text-xs text-slate-550 dark:text-slate-400">
              Followers
            </Text>
          </View>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: isDark ? "#020617" : "#f8fafc" }}
    >
      <StatusBar style={isDark ? "light" : "dark"} />

      {isPostsLoading ? (
        <View className="items-center justify-center flex-1">
          <ActivityIndicator size="small" color="#0ea5e9" />
        </View>
      ) : (
        <PostLists posts={userPosts} ListHeaderComponent={ProfileHeader} />
      )}
    </SafeAreaView>
  );
};

export default UserProfile;
