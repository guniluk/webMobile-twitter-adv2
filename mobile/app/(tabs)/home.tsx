import React from "react";
import { Text, View, Pressable, ActivityIndicator } from "react-native";
import { useColorScheme } from "nativewind";
import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { useQuery } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";

import { SignOutButton } from "../../components/signOutButton";
import { useUserSync } from "../../hooks/useUserSync";
import { PostComposer } from "../../components/PostComposer";
import { PostLists } from "../../components/PostLists";
import { useApiClient, postApi } from "../../utils/api";

const Home = () => {
  useUserSync();
  const api = useApiClient();
  const { colorScheme, toggleColorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  const {
    data: posts = [],
    isLoading,
    isRefetching,
    refetch,
  } = useQuery({
    queryKey: ["posts"],
    queryFn: async () => {
      const response = await postApi.getPosts(api);
      return response.data.posts || [];
    },
  });

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{ flex: 1, backgroundColor: isDark ? "#020617" : "#f8fafc" }}
    >
      <StatusBar style={isDark ? "light" : "dark"} />

      {/* Header */}
      <View className="flex-row items-center justify-between px-4 py-3 bg-white border-b border-slate-200 dark:border-slate-800 dark:bg-slate-900">
        <Ionicons name="logo-twitter" size={26} color="#0ea5e9" />

        {/* App Logo/Title */}
        <Text className="text-2xl font-black text-sky-500">Twitter-Clone</Text>

        {/* Theme Toggle */}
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

          {/* Sign Out Button */}
          <SignOutButton />
        </View>
      </View>

      {/* Posts Feed */}
      {isLoading ? (
        <View className="items-center justify-center flex-1 bg-slate-50 dark:bg-slate-950">
          <ActivityIndicator size="large" color="#0ea5e9" />
        </View>
      ) : (
        <PostLists
          posts={posts}
          ListHeaderComponent={<PostComposer />}
          refreshing={isRefetching}
          onRefresh={refetch}
        />
      )}
    </SafeAreaView>
  );
};

export default Home;
