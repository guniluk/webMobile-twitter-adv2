import React, { useState } from "react";
import {
  Text,
  View,
  Pressable,
  ActivityIndicator,
  FlatList,
} from "react-native";
import { useColorScheme } from "nativewind";
import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { SignOutButton } from "../../components/signOutButton";

import { useCurrentUser, useUpdateProfile } from "../../hooks/useUserProfile";
import { useUserPosts, useUserLikedPosts } from "../../hooks/usePosts";
import { useUserComments, useDeleteComment } from "../../hooks/useComments";
import { PostItem } from "../../components/PostLists";

import { CommentListItem } from "../../components/CommentListItem";
import { EditProfileModal } from "../../components/EditProfileModal";
import { ProfileHeader } from "../../components/ProfileHeader";

const Profile = () => {
  const { colorScheme, toggleColorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  const {
    data: currentUser,
    isLoading: isUserLoading,
    refetch: refetchUser,
  } = useCurrentUser();

  const [activeTab, setActiveTab] = useState<"posts" | "comments" | "likes">(
    "posts",
  );

  const {
    data: userPosts = [],
    isLoading: isPostsLoading,
    isRefetching: isPostsRefetching,
    refetch: refetchPosts,
  } = useUserPosts(currentUser?.username || "");

  const {
    data: userComments = [],
    isLoading: isCommentsLoading,
    isRefetching: isCommentsRefetching,
    refetch: refetchComments,
    error: commentsError,
  } = useUserComments(currentUser?.username || "");

  const {
    data: likedPosts = [],
    isLoading: isLikesLoading,
    isRefetching: isLikesRefetching,
    refetch: refetchLikes,
    error: likesError,
  } = useUserLikedPosts(currentUser?.username || "");

  const updateProfileMutation = useUpdateProfile();
  const deleteCommentMutation = useDeleteComment();

  React.useEffect(() => {
    if (commentsError) {
      console.error("Failed to fetch user comments:", commentsError);
    }
    if (likesError) {
      console.error("Failed to fetch user liked posts:", likesError);
    }
  }, [commentsError, likesError]);

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");

  const handleOpenEdit = () => {
    if (!currentUser) return;
    setFirstName(currentUser.firstName || "");
    setLastName(currentUser.lastName || "");
    setBio(currentUser.bio || "");
    setLocation(currentUser.location || "");
    setEditModalVisible(true);
  };

  const handleSave = () => {
    updateProfileMutation.mutate(
      { firstName, lastName, bio, location },
      {
        onSuccess: () => {
          setEditModalVisible(false);
        },
      },
    );
  };

  const handleDeleteComment = (commentId: string, postId: string) => {
    deleteCommentMutation.mutate({ commentId, postId });
  };

  const handleRefresh = async () => {
    await Promise.all([
      refetchUser(),
      refetchPosts(),
      refetchComments(),
      refetchLikes(),
    ]);
  };

  if (isUserLoading) {
    return (
      <View className="items-center justify-center flex-1 bg-slate-50 dark:bg-slate-950">
        <ActivityIndicator size="large" color="#0ea5e9" />
      </View>
    );
  }

  if (!currentUser) {
    return (
      <View className="items-center justify-center flex-1 bg-slate-50 dark:bg-slate-950">
        <Text className="text-slate-950 dark:text-white">
          사용자 정보를 찾을 수 없습니다.
        </Text>
      </View>
    );
  }

  const isDataLoading =
    activeTab === "posts"
      ? isPostsLoading
      : activeTab === "comments"
        ? isCommentsLoading
        : isLikesLoading;

  const isDataRefetching =
    activeTab === "posts"
      ? isPostsRefetching
      : activeTab === "comments"
        ? isCommentsRefetching
        : isLikesRefetching;

  const currentTabList =
    activeTab === "posts"
      ? userPosts
      : activeTab === "comments"
        ? userComments
        : likedPosts;

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{ flex: 1, backgroundColor: isDark ? "#020617" : "#f8fafc" }}
    >
      <StatusBar style={isDark ? "light" : "dark"} />

      {/* Header Bar */}
      <View className="flex-row items-center justify-between px-4 py-3 bg-white border-b border-slate-200 dark:border-slate-800 dark:bg-slate-900">
        <Text className="text-xl font-black text-slate-950 dark:text-white">
          Profile
        </Text>

        {/* Actions (Theme & Logout) */}
        <View className="flex-row items-center gap-2">
          <Pressable
            onPress={toggleColorScheme}
            className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 active:scale-95"
          >
            <Ionicons
              name={isDark ? "sunny" : "moon"}
              size={20}
              color={isDark ? "#eab308" : "#475569"}
            />
          </Pressable>
          <SignOutButton />
        </View>
      </View>

      {/* Integrated FlatList for smooth scrolling of profile header + lists */}
      {isDataLoading && currentTabList.length === 0 ? (
        <View className="items-center justify-center flex-1">
          <ActivityIndicator size="large" color="#0ea5e9" />
        </View>
      ) : (
        <FlatList
          data={currentTabList}
          keyExtractor={(item) => item._id}
          ListHeaderComponent={
            <ProfileHeader
              currentUser={currentUser}
              onOpenEdit={handleOpenEdit}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              isDark={isDark}
            />
          }
          refreshing={isDataRefetching}
          onRefresh={handleRefresh}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View className="items-center justify-center py-20">
              <Ionicons
                name={
                  activeTab === "comments"
                    ? "chatbubble-outline"
                    : "document-text-outline"
                }
                size={40}
                color={isDark ? "#475569" : "#cbd5e1"}
              />
              <Text className="mt-3 text-sm text-slate-400 dark:text-slate-500">
                {activeTab === "posts"
                  ? "There are no posts yet."
                  : activeTab === "comments"
                    ? "No replies yet."
                    : "No likes yet."}
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            if (activeTab === "comments") {
              return (
                <CommentListItem
                  comment={item}
                  onDelete={handleDeleteComment}
                />
              );
            }
            return <PostItem post={item} />;
          }}
        />
      )}

      {/* Edit Profile Modal */}
      <EditProfileModal
        visible={editModalVisible}
        onClose={() => setEditModalVisible(false)}
        firstName={firstName}
        setFirstName={setFirstName}
        lastName={lastName}
        setLastName={setLastName}
        bio={bio}
        setBio={setBio}
        location={location}
        setLocation={setLocation}
        onSave={handleSave}
        isPending={updateProfileMutation.isPending}
        isDark={isDark}
      />
    </SafeAreaView>
  );
};

export default Profile;
