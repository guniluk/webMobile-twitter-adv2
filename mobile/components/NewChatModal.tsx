import React from "react";
import { View, Text, Modal, Pressable, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { UserAvatar } from "./UserAvatar";

interface NewChatModalProps {
  visible: boolean;
  onClose: () => void;
  followingList: any[];
  onStartChat: (contact: any) => void;
  onlineUsers: string[];
  isDark: boolean;
}

export const NewChatModal: React.FC<NewChatModalProps> = ({
  visible,
  onClose,
  followingList,
  onStartChat,
  onlineUsers,
  isDark,
}) => {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View className="justify-end flex-1 bg-black/55">
        <View className="bg-white dark:bg-slate-900 rounded-t-3xl h-[70%] p-4">
          <View className="flex-row items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
            <Text className="text-lg font-bold text-slate-950 dark:text-white">
              Send a message
            </Text>
            <Pressable
              onPress={onClose}
              className="p-1 rounded-full bg-slate-100 dark:bg-slate-800"
            >
              <Ionicons
                name="close"
                size={22}
                color={isDark ? "#e2e8f0" : "#475569"}
              />
            </Pressable>
          </View>

          <ScrollView className="mt-2" showsVerticalScrollIndicator={false}>
            {followingList.length === 0 ? (
              <View className="items-center justify-center py-20">
                <Ionicons
                  name="people-outline"
                  size={40}
                  color={isDark ? "#475569" : "#cbd5e1"}
                />
                <Text className="mt-3 text-sm text-center text-slate-550 dark:text-slate-400">
                  대화할 수 있는 상대가 없습니다.{"\n"}먼저 다른 유저를
                  팔로우하거나 팔로워를 확보해 보세요!
                </Text>
              </View>
            ) : (
              followingList.map((contact: any, idx: number) => {
                const avatar =
                  contact.profilePicture ||
                  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150";
                const name =
                  `${contact.firstName || ""} ${contact.lastName || ""}`.trim() ||
                  contact.username;

                return (
                  <Pressable
                    key={idx}
                    onPress={() => onStartChat(contact)}
                    className="flex-row items-center px-2 py-3 border-b rounded-lg border-slate-100 dark:border-slate-800/60 active:bg-slate-50 dark:active:bg-slate-850"
                  >
                    <View className="mr-3">
                      <UserAvatar
                        uri={avatar}
                        userId={contact._id}
                        size={44}
                      />
                    </View>
                    <View>
                      <Text className="text-sm font-semibold text-slate-900 dark:text-white">
                        {name}
                      </Text>
                      <Text className="text-xs text-slate-550 dark:text-slate-400">
                        @{contact.username}
                      </Text>
                    </View>
                  </Pressable>
                );
              })
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};
