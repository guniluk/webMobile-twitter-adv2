import React from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { formatTimeAgo } from "./formatTimeAgo";
import { UserAvatar } from "./UserAvatar";

interface ChatRoomListProps {
  chatRooms: any[];
  filteredChatRooms: any[];
  onlineUsers: string[];
  searchInputValue: string;
  setSearchInputValue: (val: string) => void;
  onSearch: () => void;
  onClearSearch: () => void;
  isRefreshing: boolean;
  onRefresh: () => void;
  onSelectRoom: (roomId: string) => void;
  onLongPressRoom: (room: any) => void;
  onOpenNewChat: () => void;
  toggleColorScheme: () => void;
  isDark: boolean;
}

export const ChatRoomList: React.FC<ChatRoomListProps> = ({
  chatRooms,
  filteredChatRooms,
  onlineUsers,
  searchInputValue,
  setSearchInputValue,
  onSearch,
  onClearSearch,
  isRefreshing,
  onRefresh,
  onSelectRoom,
  onLongPressRoom,
  onOpenNewChat,
  toggleColorScheme,
  isDark,
}) => {
  return (
    <View className="flex-1">
      {/* Header */}
      <View className="flex-row items-center justify-between px-4 py-3 bg-white border-b border-slate-200 dark:border-slate-800 dark:bg-slate-900">
        <Text className="text-xl font-black text-slate-950 dark:text-white">
          Messages
        </Text>

        <View className="flex-row items-center space-x-2">
          <Pressable
            onPress={onOpenNewChat}
            className="p-2 mr-2 rounded-full bg-slate-100 dark:bg-slate-800 active:scale-95"
          >
            <Ionicons
              name="create-outline"
              size={20}
              color={isDark ? "#e2e8f0" : "#475569"}
            />
          </Pressable>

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
      </View>

      {/* Search Bar */}
      <View className="p-3 bg-white border-b dark:bg-slate-900 border-slate-100 dark:border-slate-800/80">
        <View className="flex-row items-center px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800">
          <Pressable onPress={onSearch} className="p-1 mr-2 active:scale-95">
            <Ionicons
              name="search"
              size={16}
              color={isDark ? "#64748b" : "#94a3b8"}
            />
          </Pressable>
          <TextInput
            value={searchInputValue}
            onChangeText={setSearchInputValue}
            placeholder="Search messages and people..."
            placeholderTextColor={isDark ? "#64748b" : "#94a3b8"}
            className="flex-1 h-8 p-0 text-sm text-slate-900 dark:text-white"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={onSearch}
          />
          {searchInputValue.length > 0 && (
            <Pressable onPress={onClearSearch} className="p-1 active:scale-95">
              <Ionicons
                name="close-circle"
                size={16}
                color={isDark ? "#64748b" : "#94a3b8"}
              />
            </Pressable>
          )}
        </View>
      </View>

      {/* Chat Rooms Scroll List */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            colors={["#0ea5e9"]}
            tintColor={isDark ? "#e2e8f0" : "#475569"}
          />
        }
      >
        {chatRooms.length === 0 ? (
          <View className="items-center justify-center flex-1 px-8 py-20">
            <Ionicons
              name="chatbubbles-outline"
              size={48}
              color={isDark ? "#475569" : "#cbd5e1"}
            />
            <Text className="mt-4 text-sm text-center text-slate-550 dark:text-slate-400">
              아직 대화 내역이 없습니다.{"\n"}우측 상단의 새 메시지 아이콘을
              눌러 대화를 시작해 보세요.
            </Text>
          </View>
        ) : filteredChatRooms.length === 0 ? (
          <View className="items-center justify-center flex-1 px-8 py-20">
            <Ionicons
              name="search-outline"
              size={48}
              color={isDark ? "#475569" : "#cbd5e1"}
            />
            <Text className="mt-4 text-sm text-center text-slate-550 dark:text-slate-400">
              해당되는 유저나 대화내역이 없습니다.
            </Text>
          </View>
        ) : (
          filteredChatRooms.map((room: any) => {
            const name =
              `${room.otherUser?.firstName || ""} ${room.otherUser?.lastName || ""}`.trim() ||
              room.otherUser?.username;
            const avatar =
              room.otherUser?.profilePicture ||
              "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150";
            const time = formatTimeAgo(room.lastMessageAt);

            return (
              <Pressable
                key={room._id}
                onPress={() => onSelectRoom(room._id)}
                onLongPress={() => onLongPressRoom(room)}
                delayLongPress={600}
                className="flex-row items-center p-4 bg-white border-b border-slate-200 dark:border-slate-800 dark:bg-slate-900 active:bg-slate-50 dark:active:bg-slate-850"
              >
                <View className="mr-3">
                  <UserAvatar
                    uri={avatar}
                    userId={room.otherUser?._id}
                    size={48}
                  />
                </View>

                <View className="flex-1">
                  <View className="flex-row items-baseline justify-between mb-1">
                    <View className="flex-row items-center flex-1 mr-2">
                      <Text
                        className="font-bold text-slate-950 dark:text-white mr-1 text-sm max-w-[60%]"
                        numberOfLines={1}
                      >
                        {name}
                      </Text>
                      <Text
                        className="flex-1 text-xs text-slate-550 dark:text-slate-400"
                        numberOfLines={1}
                      >
                        @{room.otherUser?.username}
                      </Text>
                    </View>
                    <Text className="text-xs text-slate-400 dark:text-slate-500">
                      {time}
                    </Text>
                  </View>

                  <Text
                    numberOfLines={1}
                    className={`text-sm ${
                      room.unread
                        ? "font-bold text-slate-950 dark:text-white"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {room.lastMessage}
                  </Text>
                </View>

                {room.unread && (
                  <View className="w-2.5 h-2.5 bg-red-500 rounded-full ml-2" />
                )}
              </Pressable>
            );
          })
        )}
      </ScrollView>

      {/* Action Guide */}
      <View className="flex-row items-center justify-center py-3 bg-white border-t dark:bg-slate-900 border-slate-200 dark:border-slate-800/80">
        <Ionicons
          name="information-circle-outline"
          size={13}
          color={isDark ? "#64ff8b" : "#00a3ff"}
          style={{ marginRight: 4 }}
        />
        <Text className="text-xs italic font-medium text-slate-550 dark:text-slate-400">
          탭하여 대화방 열기, 길게 눌러 대화방 삭제
        </Text>
      </View>
    </View>
  );
};
