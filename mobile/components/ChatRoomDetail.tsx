import React from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  KeyboardAvoidingView,
  ActivityIndicator,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { UserAvatar } from "./UserAvatar";

interface ChatRoomDetailProps {
  otherUser: any;
  onlineUsers: string[];
  messages: any[];
  currentUser: any;
  isMessagesLoading: boolean;
  inputText: string;
  setInputText: (val: string) => void;
  onSendMessage: () => void;
  isSendPending: boolean;
  onBack: () => void;
  scrollViewRef: React.RefObject<ScrollView | null>;
  isDark: boolean;
}

export const ChatRoomDetail: React.FC<ChatRoomDetailProps> = ({
  otherUser,
  onlineUsers,
  messages,
  currentUser,
  isMessagesLoading,
  inputText,
  setInputText,
  onSendMessage,
  isSendPending,
  onBack,
  scrollViewRef,
  isDark,
}) => {
  const detailName =
    `${otherUser?.firstName || ""} ${otherUser?.lastName || ""}`.trim() ||
    otherUser?.username;
  const detailAvatar =
    otherUser?.profilePicture ||
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150";

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
      className="flex-1"
    >
      {/* 헤더 */}
      <View className="flex-row items-center px-4 py-3 bg-white border-b border-slate-200 dark:border-slate-800 dark:bg-slate-900">
        <Pressable
          onPress={onBack}
          className="p-1 mr-2 rounded-full active:bg-slate-100 dark:active:bg-slate-800"
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color={isDark ? "#f8fafc" : "#0f172a"}
          />
        </Pressable>

        <View className="mr-3">
          <UserAvatar uri={detailAvatar} userId={otherUser?._id} size={36} />
        </View>

        <View className="flex-1">
          <Text className="text-base font-bold leading-tight text-slate-900 dark:text-white">
            {detailName}
          </Text>
        </View>
      </View>


      {/* 메시지 영역 */}
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
        className="flex-1"
        showsVerticalScrollIndicator={false}
      >
        {isMessagesLoading && messages.length === 0 ? (
          <View className="items-center justify-center flex-1 py-20">
            <ActivityIndicator size="small" color="#0ea5e9" />
          </View>
        ) : messages.length === 0 ? (
          <View className="items-center justify-center flex-1 pt-10">
            <Text className="text-sm text-center text-slate-400 dark:text-slate-550">
              아직 메시지가 없습니다. 메시지를 보내 대화를 시작하세요!
            </Text>
          </View>
        ) : (
          messages.map((message: any) => {
            const isMe = message.sender?._id === currentUser?._id;
            const dateObj = new Date(message.createdAt);
            const msgTime = isNaN(dateObj.getTime())
              ? ""
              : dateObj.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                });

            return (
              <View
                key={message._id}
                className={`flex-row mb-4 ${isMe ? "justify-end" : "justify-start"}`}
              >
                {!isMe && (
                  <View className="self-end mb-1 mr-2">
                    <UserAvatar
                      uri={detailAvatar}
                      size={28}
                      showStatus={false}
                    />
                  </View>
                )}
                <View className="max-w-[75%]">
                  <View
                    className={`px-4 py-2.5 rounded-2xl ${
                      isMe
                        ? "bg-sky-500 rounded-tr-none"
                        : "bg-slate-200 dark:bg-slate-800 rounded-tl-none"
                    }`}
                  >
                    <Text
                      className={`text-sm ${isMe ? "text-white" : "text-slate-900 dark:text-slate-100"}`}
                    >
                      {message.text}
                    </Text>
                  </View>
                  <Text
                    className={`text-[10px] text-slate-400 mt-1 ${isMe ? "text-right" : "text-left"}`}
                  >
                    {msgTime}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* 메시지 입력창 */}
      <View className="flex-row items-center px-4 py-3 bg-white border-t dark:bg-slate-900 border-slate-200 dark:border-slate-800">
        <TextInput
          value={inputText}
          onChangeText={setInputText}
          placeholder="메시지 입력..."
          placeholderTextColor={isDark ? "#64748b" : "#94a3b8"}
          className="flex-1 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white px-4 py-2.5 rounded-full text-sm mr-3 max-h-20"
          multiline
        />
        <Pressable
          onPress={onSendMessage}
          disabled={!inputText.trim() || isSendPending}
          className={`p-2.5 rounded-full active:scale-95 ${
            inputText.trim() ? "bg-sky-500" : "bg-slate-100 dark:bg-slate-800"
          }`}
        >
          {isSendPending ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <Ionicons
              name="send"
              size={18}
              color={
                inputText.trim() ? "#ffffff" : isDark ? "#64748b" : "#94a3b8"
              }
            />
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
};
