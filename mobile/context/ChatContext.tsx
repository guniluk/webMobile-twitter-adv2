import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { View, Text, TouchableOpacity, Image, Animated, Platform } from "react-native";
import { useRouter } from "expo-router";
import { getSocket } from "../utils/socket";
import { useCurrentUser } from "../hooks/useUserProfile";
import { useAuth } from "@clerk/expo";
import { queryClient } from "../utils/queryClient";

interface ChatContextProps {
  activeChatId: string | null;
  setActiveChatId: (id: string | null) => void;
  newChatRecipient: any | null;
  setNewChatRecipient: (recipient: any | null) => void;
  onlineUsers: string[];
}

const ChatContext = createContext<ChatContextProps | undefined>(undefined);

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [newChatRecipient, setNewChatRecipient] = useState<any | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [notification, setNotification] = useState<{
    senderName: string;
    text: string;
    profilePicture: string;
    roomId: string;
  } | null>(null);

  const { isSignedIn } = useAuth();
  const { data: currentUser } = useCurrentUser();
  const router = useRouter();

  // Animation value for banner
  const translateY = useRef(new Animated.Value(-150)).current;
  const autoHideTimerRef = useRef<NodeJS.Timeout | null>(null);

  const hideNotification = () => {
    Animated.timing(translateY, {
      toValue: -150,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setNotification(null);
    });
  };

  useEffect(() => {
    if (!isSignedIn || !currentUser?._id) {
      setOnlineUsers([]);
      return;
    }

    const s = getSocket();
    if (!s) return;

    const notificationEvent = `new_message_notification_${currentUser._id}`;

    // 1. 알림 리스너
    const handleNotification = (data: { roomId: string; message: any }) => {
      console.log("[SocketContext] Received notification:", data);
      
      // 대화방 리스트 캐시 즉시 갱신
      queryClient.invalidateQueries({ queryKey: ["chatRooms"] });

      // 유저가 현재 해당 대화방에 들어가 있는 상황이 아니면 알림을 띄움
      if (activeChatId !== data.roomId) {
        const sender = data.message.sender;
        const senderName = `${sender.firstName || ""} ${sender.lastName || ""}`.trim() || sender.username;
        
        setNotification({
          senderName,
          text: data.message.text,
          profilePicture: sender.profilePicture,
          roomId: data.roomId,
        });

        // 애니메이션 시작
        Animated.spring(translateY, {
          toValue: Platform.OS === "ios" ? 40 : 20, // 상태바 밑으로 여유를 두어 표시
          useNativeDriver: true,
          tension: 15,
          friction: 5,
        }).start();

        // 4초 후 자동 닫힘
        if (autoHideTimerRef.current) {
          clearTimeout(autoHideTimerRef.current);
        }
        autoHideTimerRef.current = setTimeout(() => {
          hideNotification();
        }, 4000);
      }
    };

    // 2. 온라인 유저 갱신 리스너
    const handleOnlineUsers = (users: string[]) => {
      setOnlineUsers(users);
    };

    s.on(notificationEvent, handleNotification);
    s.on("get_online_users", handleOnlineUsers);
    
    return () => {
      s.off(notificationEvent, handleNotification);
      s.off("get_online_users", handleOnlineUsers);
      setOnlineUsers([]);
      if (autoHideTimerRef.current) {
        clearTimeout(autoHideTimerRef.current);
      }
    };
  }, [currentUser?._id, activeChatId, isSignedIn]);

  const handleBannerPress = () => {
    if (notification) {
      setNewChatRecipient(null);
      setActiveChatId(notification.roomId);
      hideNotification();
      
      // 메시지 탭으로 부드럽게 화면 전환
      router.push("/(tabs)/messages");
    }
  };

  return (
    <ChatContext.Provider
      value={{
        activeChatId,
        setActiveChatId,
        newChatRecipient,
        setNewChatRecipient,
        onlineUsers,
      }}
    >
      {children}
      {notification && (
        <Animated.View
          style={{
            position: "absolute",
            top: 25,
            left: 16,
            right: 16,
            zIndex: 9999,
            transform: [{ translateY }],
          }}
        >
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={handleBannerPress}
            style={{
              backgroundColor: "rgba(15, 23, 42, 0.96)", // 세련된 다크슬레이트
              borderWidth: 1.5,
              borderColor: "rgba(30, 41, 59, 0.9)",
              borderRadius: 24,
              paddingVertical: 14,
              paddingHorizontal: 16,
              flexDirection: "row",
              alignItems: "center",
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.45,
              shadowRadius: 12,
              elevation: 12,
            }}
          >
            <Image
              source={{
                uri: notification.profilePicture || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100",
              }}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                marginRight: 14,
                borderWidth: 1.8,
                borderColor: "#0ea5e9", // 세련된 하늘색 테두리
              }}
            />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={{ fontWeight: "800", fontSize: 14, color: "#ffffff" }}>
                  {notification.senderName}
                </Text>
                <View style={{ backgroundColor: "rgba(14, 165, 233, 0.15)", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 }}>
                  <Text style={{ fontSize: 10, color: "#38bdf8", fontWeight: "700" }}>
                    새 메시지 💬
                  </Text>
                </View>
              </View>
              <Text numberOfLines={1} style={{ fontSize: 12.5, color: "#cbd5e1", marginTop: 3, fontWeight: "500" }}>
                {notification.text}
              </Text>
            </View>
          </TouchableOpacity>
        </Animated.View>
      )}
    </ChatContext.Provider>
  );
};

export const useChat = () => {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error("useChat must be used within a ChatProvider");
  }
  return context;
};
