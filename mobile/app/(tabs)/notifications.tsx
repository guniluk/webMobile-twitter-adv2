import React from "react";
import {
  Text,
  View,
  FlatList,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { useColorScheme } from "nativewind";
import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useNotifications,
  useDeleteNotification,
} from "../../hooks/useNotifications";
import { formatTimeAgo } from "../../components/formatTimeAgo";
import { UserAvatar } from "../../components/UserAvatar";

const Notifications = () => {
  const { colorScheme, toggleColorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  const {
    data: notifications = [],
    isLoading,
    isRefetching,
    refetch,
  } = useNotifications();

  const deleteMutation = useDeleteNotification();

  const handleDelete = (id: string) => {
    deleteMutation.mutate(id);
  };

  const renderItem = ({ item: notif }: any) => {
    let icon = <Ionicons name="heart" size={24} color="#ef4444" />;
    let actionText = " likes your post.";

    if (notif.type === "comment") {
      icon = <Ionicons name="chatbubble" size={22} color="#0ea5e9" />;
      actionText = " comments on your post.";
    } else if (notif.type === "follow") {
      icon = <Ionicons name="person-add" size={22} color="#3b82f6" />;
      actionText = " follows you.";
    }

    const fromUser = notif.from;
    const avatar =
      fromUser?.profilePicture ||
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100";
    const name = `${fromUser?.firstName || ""} ${fromUser?.lastName || ""}`;
    const timeAgo = formatTimeAgo(notif.createdAt);

    return (
      <View className="flex-row p-4 bg-white border-b border-slate-200 dark:border-slate-800 dark:bg-slate-900">
        {/* Type Icon */}
        <View className="items-end w-8 mr-3">{icon}</View>

        {/* Detail Content */}
        <View className="flex-1">
          <View className="flex-row items-center justify-between mb-2">
            <UserAvatar uri={avatar} userId={notif.from?._id} size={32} />
            <View className="flex-row items-center gap-2">
              <Text className="text-xs text-slate-400 dark:text-slate-500">
                {timeAgo}
              </Text>
              <Pressable
                onPress={() => handleDelete(notif._id)}
                className="p-1 active:scale-95"
              >
                <Ionicons
                  name="close"
                  size={16}
                  color={isDark ? "#475569" : "#94a3b8"}
                />
              </Pressable>
            </View>
          </View>

          <Text className="mb-2 text-sm text-slate-800 dark:text-slate-200">
            <Text className="font-bold text-slate-950 dark:text-white">
              {name}{" "}
            </Text>
            {actionText}
          </Text>

          {/* 댓글 알림 처리: 원 post + 남긴 댓글 */}
          {notif.type === "comment" && (
            <View className="mt-2">
              {notif.post && notif.post.content && (
                <View className="bg-slate-50 dark:bg-slate-800/30 p-2.5 rounded-lg border-l-2 border-slate-300 dark:border-slate-700 mb-2">
                  <Text className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold mb-0.5">
                    The Original Post
                  </Text>
                  <Text
                    className="text-xs text-slate-400 dark:text-slate-500"
                    numberOfLines={2}
                    ellipsizeMode="tail"
                  >
                    {notif.post.content}
                  </Text>
                </View>
              )}
              {notif.comment && notif.comment.content && (
                <View className="p-3 border bg-sky-50/40 dark:bg-sky-950/10 rounded-xl border-sky-100/50 dark:border-sky-950/30">
                  <Text className="text-[10px] text-sky-600 dark:text-sky-400 font-semibold mb-1">
                    The Comment You Left
                  </Text>
                  <Text className="text-xs text-slate-700 dark:text-slate-200">
                    {notif.comment.content}
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* 좋아요 알림 처리: 해당 post 내용 */}
          {notif.type === "like" && notif.post && notif.post.content && (
            <View className="p-3 mt-2 border bg-rose-50/40 dark:bg-rose-950/10 rounded-xl border-rose-100/50 dark:border-rose-950/30">
              <Text className="text-[10px] text-rose-500 dark:text-rose-450 font-semibold mb-1">
                The Liked Post
              </Text>
              <Text
                className="text-xs text-slate-600 dark:text-slate-400"
                numberOfLines={3}
                ellipsizeMode="tail"
              >
                {notif.post.content}
              </Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{ flex: 1, backgroundColor: isDark ? "#020617" : "#f8fafc" }}
    >
      <StatusBar style={isDark ? "light" : "dark"} />

      {/* Header */}
      <View className="flex-row items-center justify-between px-4 py-3 bg-white border-b border-slate-200 dark:border-slate-800 dark:bg-slate-900">
        <Text className="text-xl font-black text-slate-950 dark:text-white">
          Notifications
        </Text>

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
      </View>

      {/* Notifications List */}
      {isLoading ? (
        <View className="items-center justify-center flex-1">
          <ActivityIndicator size="large" color="#0ea5e9" />
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          showsVerticalScrollIndicator={false}
          refreshing={isRefetching}
          onRefresh={refetch}
          ListEmptyComponent={
            <View className="items-center justify-center flex-1 px-8 py-20">
              <Ionicons
                name="notifications-off-outline"
                size={48}
                color={isDark ? "#475569" : "#cbd5e1"}
              />
              <Text className="mt-4 text-center text-slate-550 dark:text-slate-400">
                There are no notifications yet.
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
};

export default Notifications;
