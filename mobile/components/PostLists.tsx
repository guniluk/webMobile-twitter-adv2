import React, { useState } from "react";
import {
  FlatList,
  View,
  Image,
  Text,
  Pressable,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useColorScheme } from "nativewind";
import { useRouter } from "expo-router";

import { formatTimeAgo } from "./formatTimeAgo";
import { useCurrentUser } from "../hooks/useUserProfile";
import { useLikePost, useDeletePost } from "../hooks/usePosts";
import {
  useComments,
  useCreateComment,
  useDeleteComment,
} from "../hooks/useComments";
import { UserAvatar } from "./UserAvatar";

export interface Post {
  _id: string;
  user: {
    _id: string;
    username: string;
    firstName: string;
    lastName: string;
    profilePicture?: string;
  };
  content: string;
  image?: string;
  likes: string[];
  comments: any[];
  createdAt: string;
  updatedAt: string;
}

interface PostListsProps {
  posts: Post[];
  ListHeaderComponent?: React.ComponentType<any> | React.ReactElement | null;
  refreshing?: boolean;
  onRefresh?: () => void;
}

interface CommentModalProps {
  visible: boolean;
  onClose: () => void;
  post: Post;
}

const CommentModal = ({ visible, onClose, post }: CommentModalProps) => {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const { data: currentUser } = useCurrentUser();
  const { data: comments = [], isLoading } = useComments(post._id);
  const createCommentMutation = useCreateComment();
  const deleteCommentMutation = useDeleteComment();
  const [commentText, setCommentText] = useState("");

  const handleSend = () => {
    if (!commentText.trim()) return;
    createCommentMutation.mutate(
      { postId: post._id, content: commentText.trim() },
      {
        onSuccess: () => {
          setCommentText("");
        },
      },
    );
  };

  const handleDelete = (commentId: string) => {
    Alert.alert(
      "답글 삭제",
      "정말 이 답글을 삭제하시겠습니까?",
      [
        { text: "취소", style: "cancel" },
        {
          text: "삭제",
          style: "destructive",
          onPress: () => {
            deleteCommentMutation.mutate({ commentId, postId: post._id });
          },
        },
      ],
      { cancelable: true },
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="justify-end flex-1 bg-black/60"
      >
        <View className="bg-white dark:bg-slate-900 rounded-t-3xl h-[80%] p-4">
          {/* Header */}
          <View className="flex-row items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
            <Text className="text-base font-bold text-slate-900 dark:text-white">
              Comments
            </Text>
            <Pressable
              onPress={onClose}
              className="p-1.5 rounded-full bg-slate-100 dark:bg-slate-800"
            >
              <Ionicons
                name="close"
                size={20}
                color={isDark ? "#e2e8f0" : "#475569"}
              />
            </Pressable>
          </View>

          {/* Comments List */}
          {isLoading ? (
            <View className="items-center justify-center flex-1">
              <ActivityIndicator size="small" color="#0ea5e9" />
            </View>
          ) : (
            <FlatList
              data={comments}
              keyExtractor={(item) => item._id}
              showsVerticalScrollIndicator={false}
              className="flex-1 mt-2"
              ListEmptyComponent={
                <View className="items-center py-20">
                  <Text className="text-sm text-slate-400 dark:text-slate-500">
                    Leave the first comment!
                  </Text>
                </View>
              }
              renderItem={({ item: comment }) => {
                const commentAvatar =
                  comment.user?.profilePicture ||
                  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100";
                const commentName = `${comment.user?.firstName || ""} ${comment.user?.lastName || ""}`;
                const commentUsername = `@${comment.user?.username || ""}`;
                const isOwnComment = currentUser
                  ? comment.user?._id === currentUser._id
                  : false;

                return (
                  <View className="flex-row py-3 border-b border-slate-150 dark:border-slate-800/50">
                    <View className="mr-2.5">
                      <UserAvatar
                        uri={commentAvatar}
                        userId={comment.user?._id}
                        size={32}
                      />
                    </View>
                    <View className="flex-1">
                      <View className="flex-row items-center justify-between mb-0.5">
                        <View className="flex-row items-center flex-1 mr-2">
                          <Text
                            className="font-semibold text-slate-900 dark:text-white text-[11px] mr-1 max-w-[50%]"
                            numberOfLines={1}
                            ellipsizeMode="tail"
                          >
                            {commentName}
                          </Text>
                          <Text
                            className="text-slate-500 dark:text-slate-400 text-[9px] flex-1"
                            numberOfLines={1}
                            ellipsizeMode="tail"
                          >
                            {commentUsername}
                          </Text>
                        </View>
                        {isOwnComment && (
                          <Pressable
                            onPress={() => handleDelete(comment._id)}
                            className="p-1 mr-1"
                          >
                            <Ionicons
                              name="trash-outline"
                              size={13}
                              color="#ef4444"
                            />
                          </Pressable>
                        )}
                      </View>
                      <Text className="text-xs leading-relaxed text-slate-700 dark:text-slate-350">
                        {comment.content}
                      </Text>
                    </View>
                  </View>
                );
              }}
            />
          )}

          {/* Comment Input */}
          <View className="flex-row items-center pt-3 border-t border-slate-200 dark:border-slate-800">
            <TextInput
              value={commentText}
              onChangeText={setCommentText}
              placeholder="Input comments..."
              placeholderTextColor={isDark ? "#64748b" : "#94a3b8"}
              className="flex-1 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white px-4 py-2.5 rounded-full text-xs mr-3 max-h-20"
              multiline
            />
            <Pressable
              onPress={handleSend}
              disabled={!commentText.trim() || createCommentMutation.isPending}
              className={`p-2.5 rounded-full ${
                commentText.trim()
                  ? "bg-sky-500"
                  : "bg-slate-100 dark:bg-slate-800"
              }`}
            >
              {createCommentMutation.isPending ? (
                <ActivityIndicator size="small" color="white" />
              ) : (
                <Ionicons
                  name="send"
                  size={16}
                  color={
                    commentText.trim()
                      ? "white"
                      : isDark
                        ? "#64748b"
                        : "#94a3b8"
                  }
                />
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export const PostItem = ({ post }: { post: Post }) => {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const router = useRouter();
  const { data: currentUser } = useCurrentUser();
  const likeMutation = useLikePost();
  const deleteMutation = useDeletePost();

  const [commentModalVisible, setCommentModalVisible] = useState(false);

  const isLiked = currentUser ? post.likes.includes(currentUser._id) : false;
  const isOwnPost = currentUser ? post.user?._id === currentUser._id : false;

  const handleLike = () => {
    likeMutation.mutate(post._id);
  };

  const handleDelete = () => {
    Alert.alert(
      "게시글 삭제",
      "정말 이 게시글을 삭제하시겠습니까?",
      [
        { text: "취소", style: "cancel" },
        {
          text: "삭제",
          style: "destructive",
          onPress: () => {
            deleteMutation.mutate(post._id);
          },
        },
      ],
      { cancelable: true },
    );
  };

  const handleGoToProfile = () => {
    if (!post.user?.username) return;
    router.push({
      pathname: "/user/[username]" as any,
      params: { username: post.user.username },
    });
  };

  const userAvatar =
    post.user?.profilePicture ||
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100";
  const fullName = `${post.user?.firstName || ""} ${post.user?.lastName || ""}`;
  const formattedUsername = `@${post.user?.username || ""}`;
  const timeAgo = formatTimeAgo(post.createdAt);

  return (
    <View className="p-4 bg-white border-b border-slate-200 dark:border-slate-800 dark:bg-slate-900">
      <View className="flex-row">
        <Pressable onPress={handleGoToProfile} className="active:scale-95">
          <View className="mr-2">
            <UserAvatar
              uri={userAvatar}
              userId={post.user?._id}
              size={32}
            />
          </View>
        </Pressable>
        <View className="flex-1">
          {/* User Info & Delete */}
          <View className="flex-row items-center justify-between mb-1">
            <Pressable
              onPress={handleGoToProfile}
              className="flex-row items-center flex-1 mr-2 active:opacity-75"
            >
              <View className="flex-row items-center flex-1 pr-1">
                <Text
                  className="font-bold text-slate-950 dark:text-white mr-1 text-[12px] max-w-[50%]"
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {fullName}
                </Text>
                <Text
                  className="text-slate-500 dark:text-slate-400 text-[10px] flex-1 mr-1"
                  numberOfLines={1}
                  ellipsizeMode="tail"
                >
                  {formattedUsername}
                </Text>
              </View>
              <Text className="text-slate-400 dark:text-slate-500 text-[10px] shrink-0">
                · {timeAgo}
              </Text>
            </Pressable>
            {isOwnPost && (
              <Pressable
                onPress={handleDelete}
                className="p-1 mr-1 active:scale-95"
              >
                <Ionicons name="trash-outline" size={14} color="#ef4444" />
              </Pressable>
            )}
          </View>

          {/* Content */}
          {post.content ? (
            <Text className="mb-3 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
              {post.content}
            </Text>
          ) : null}

          {/* Post Image */}
          {post.image ? (
            <View className="mb-3 overflow-hidden border rounded-2xl border-slate-200 dark:border-slate-800">
              <Image
                source={{ uri: post.image }}
                className="w-full h-48"
                resizeMode="cover"
              />
            </View>
          ) : null}

          {/* Actions */}
          <View className="flex-row justify-between pr-8">
            <Pressable
              onPress={() => setCommentModalVisible(true)}
              className="flex-row items-center"
            >
              <Ionicons
                name="chatbubble-outline"
                size={16}
                color={isDark ? "#64748b" : "#94a3b8"}
              />
              <Text className="ml-1 text-xs text-slate-500 dark:text-slate-400">
                {post.comments ? post.comments.length : 0}
              </Text>
            </Pressable>
            <Pressable className="flex-row items-center">
              <Ionicons
                name="repeat-outline"
                size={18}
                color={isDark ? "#64748b" : "#94a3b8"}
              />
              <Text className="ml-1 text-xs text-slate-500 dark:text-slate-400">
                0
              </Text>
            </Pressable>
            <Pressable onPress={handleLike} className="flex-row items-center">
              <Ionicons
                name={isLiked ? "heart" : "heart-outline"}
                size={16}
                color={isLiked ? "#ef4444" : isDark ? "#64748b" : "#94a3b8"}
              />
              <Text className="ml-1 text-xs text-slate-500 dark:text-slate-400">
                {post.likes ? post.likes.length : 0}
              </Text>
            </Pressable>
            <Pressable className="flex-row items-center">
              <Ionicons
                name="share-outline"
                size={16}
                color={isDark ? "#64748b" : "#94a3b8"}
              />
            </Pressable>
          </View>
        </View>
      </View>

      <CommentModal
        visible={commentModalVisible}
        onClose={() => setCommentModalVisible(false)}
        post={post}
      />
    </View>
  );
};

export const PostLists = ({
  posts,
  ListHeaderComponent,
  refreshing,
  onRefresh,
}: PostListsProps) => {
  return (
    <FlatList
      data={posts}
      keyExtractor={(item) => item._id}
      renderItem={({ item }) => <PostItem post={item} />}
      ListHeaderComponent={ListHeaderComponent}
      showsVerticalScrollIndicator={false}
      refreshing={refreshing}
      onRefresh={onRefresh}
    />
  );
};
