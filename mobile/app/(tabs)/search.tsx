import React, { useState } from "react";
import {
  Text,
  View,
  ScrollView,
  Pressable,
  TextInput,
  Image,
  ActivityIndicator,
  Keyboard,
} from "react-native";
import { useColorScheme } from "nativewind";
import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { UserAvatar } from "../../components/UserAvatar";
import {
  useSearchUsers,
  useFollowUser,
  useCurrentUser,
} from "../../hooks/useUserProfile";

const Search = () => {
  const { colorScheme, toggleColorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  const [searchQuery, setSearchQuery] = useState("");
  const [activeSearchQuery, setActiveSearchQuery] = useState("");

  const { data: currentUser } = useCurrentUser();
  const {
    data: searchedUsers = [],
    isLoading,
    isError,
  } = useSearchUsers(activeSearchQuery);
  const followMutation = useFollowUser();

  const handleSearch = () => {
    if (!searchQuery.trim()) return;
    setActiveSearchQuery(searchQuery.trim());
    Keyboard.dismiss();
  };

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{ flex: 1, backgroundColor: isDark ? "#020617" : "#f8fafc" }}
    >
      <StatusBar style={isDark ? "light" : "dark"} />

      {/* Header with Search Input & Theme Switcher */}
      <View className="flex-row items-center gap-3 px-4 py-3 bg-white border-b border-slate-200 dark:border-slate-800 dark:bg-slate-900">
        {/* Search Input Box */}
        <View className="flex-row items-center flex-1 px-3 py-2 rounded-full bg-slate-100 dark:bg-slate-800">
          <Ionicons
            name="search"
            size={18}
            color={isDark ? "#94a3b8" : "#64748b"}
            className="mr-2"
          />
          <TextInput
            placeholder="Find Users (Ex: Mike)"
            placeholderTextColor={isDark ? "#64748b" : "#94a3b8"}
            className="flex-1 p-0 text-sm text-left text-slate-900 dark:text-white"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchQuery ? (
            <Pressable
              onPress={() => {
                setSearchQuery("");
                setActiveSearchQuery("");
              }}
            >
              <Ionicons
                name="close-circle"
                size={16}
                color={isDark ? "#64748b" : "#94a3b8"}
              />
            </Pressable>
          ) : null}
        </View>

        {/* Theme Toggle */}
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

      {/* Content Scroll */}
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Search Results Section */}
        {activeSearchQuery ? (
          <View className="mb-4">
            <View className="px-4 py-3 border-b bg-slate-100/50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800">
              <Text className="text-xs font-bold text-slate-550 dark:text-slate-400">
                Results
              </Text>
            </View>

            {isLoading ? (
              <View className="items-center py-12 bg-white dark:bg-slate-900">
                <ActivityIndicator size="small" color="#0ea5e9" />
              </View>
            ) : isError || searchedUsers.length === 0 ? (
              <View className="items-center py-12 bg-white border-b dark:bg-slate-900 border-slate-200 dark:border-slate-800">
                <Text className="text-sm text-slate-500 dark:text-slate-400">
                  No users found.
                </Text>
              </View>
            ) : (
              <View className="bg-white border-b dark:bg-slate-900 border-slate-200 dark:border-slate-800">
                {searchedUsers.map((userItem: any) => {
                  const isFollowing =
                    currentUser &&
                    Array.isArray(currentUser.following) &&
                    currentUser.following.some((f: any) =>
                      typeof f === "object" && f !== null
                        ? f._id === userItem._id
                        : f === userItem._id,
                    );
                  const userAvatar =
                    userItem.profilePicture ||
                    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100";
                  const fullName = `${userItem.firstName || ""} ${userItem.lastName || ""}`;

                  return (
                    <View
                      key={userItem._id}
                      className="flex-row items-center justify-between p-4 border-b border-slate-100 dark:border-slate-800/60 active:bg-slate-50 dark:active:bg-slate-850"
                    >
                      <View className="flex-row items-center flex-1 mr-3">
                        <View className="mr-3">
                          <UserAvatar
                            uri={userAvatar}
                            userId={userItem._id}
                            size={44}
                          />
                        </View>
                        <View className="flex-1">
                          <Text
                            className="text-sm font-semibold text-slate-900 dark:text-white"
                            numberOfLines={1}
                          >
                            {fullName}
                          </Text>
                          <Text
                            className="text-xs text-slate-550 dark:text-slate-400"
                            numberOfLines={1}
                          >
                            @{userItem.username}
                          </Text>
                        </View>
                      </View>

                      {/* Follow / Unfollow Button */}
                      {currentUser?._id !== userItem._id && (
                        <Pressable
                          onPress={() => followMutation.mutate(userItem._id)}
                          disabled={followMutation.isPending}
                          className={`px-4 py-1.5 rounded-full border active:scale-95 ${
                            isFollowing
                              ? "border-red-200 dark:border-red-950 bg-red-50/50 dark:bg-red-950/20"
                              : "border-sky-500 bg-sky-500"
                          }`}
                        >
                          {followMutation.isPending ? (
                            <ActivityIndicator
                              size="small"
                              color={isFollowing ? "#ef4444" : "white"}
                            />
                          ) : (
                            <Text
                              className={`text-xs font-bold ${
                                isFollowing
                                  ? "text-red-600 dark:text-red-400"
                                  : "text-white"
                              }`}
                            >
                              {isFollowing ? "unfollow" : "follow"}
                            </Text>
                          )}
                        </Pressable>
                      )}
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        ) : (
          <View className="items-center justify-center py-24">
            <Ionicons
              name="search-outline"
              size={48}
              color={isDark ? "#475569" : "#cbd5e1"}
            />
            <Text className="mt-4 text-sm font-medium text-center text-slate-550 dark:text-slate-400">
              Find Users by typing the search bar above.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

export default Search;
