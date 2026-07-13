import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import { View, ScrollView, Alert, ActivityIndicator } from "react-native";
import { useColorScheme } from "nativewind";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";

import { useCurrentUser } from "../../hooks/useUserProfile";
import {
  useChatRooms,
  useChatMessages,
  useSendMessage,
  useDeleteChatRoom,
} from "../../hooks/useMessages";
import { getSocket, subscribeOnlineUsers } from "../../utils/socket";
import { useChat } from "../../context/ChatContext";

import { NewChatModal } from "../../components/NewChatModal";
import { ChatRoomList } from "../../components/ChatRoomList";
import { ChatRoomDetail } from "../../components/ChatRoomDetail";

const Messages = () => {
  const { colorScheme, toggleColorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  const { data: currentUser, isLoading: isUserLoading } = useCurrentUser();

  const [searchInputValue, setSearchInputValue] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleSearch = () => {
    setSearchQuery(searchInputValue);
    setTimeout(() => refetchRooms(), 50);
  };

  const handleClearSearch = () => {
    setSearchInputValue("");
    setSearchQuery("");
    setTimeout(() => refetchRooms(), 50);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refetchRooms();
    } catch (error) {
      console.error("Failed to refetch chat rooms:", error);
    } finally {
      setIsRefreshing(false);
    }
  };

  // 대화방 목록 조회
  const {
    data: chatRooms = [],
    isLoading: isRoomsLoading,
    refetch: refetchRooms,
  } = useChatRooms(searchQuery);

  const { activeChatId, setActiveChatId, newChatRecipient, setNewChatRecipient } = useChat();
  const [isNewChatModalVisible, setIsNewChatModalVisible] = useState(false);
  const [inputText, setInputText] = useState("");

  const filteredChatRooms = chatRooms;

  // 현재 대화방 메시지 조회
  const { data: messages = [], isLoading: isMessagesLoading } =
    useChatMessages(activeChatId);

  const sendMessageMutation = useSendMessage();
  const deleteRoomMutation = useDeleteChatRoom();

  const scrollViewRef = useRef<ScrollView>(null);
  const queryClient = useQueryClient();
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);

  // 1. 연락처 목록(팔로잉 & 팔로워 교집합 맵) 계산을 useMemo 캐싱 처리하여 렌더링 최적화
  const followingList = useMemo(() => {
    const rawFollowing =
      currentUser && Array.isArray(currentUser.following)
        ? currentUser.following
        : [];
    const rawFollowers =
      currentUser && Array.isArray(currentUser.followers)
        ? currentUser.followers
        : [];

    const contactsMap = new Map();
    rawFollowing.forEach((u: any) => {
      if (u && typeof u === "object" && u._id && u.username) {
        contactsMap.set(u._id, u);
      }
    });
    rawFollowers.forEach((u: any) => {
      if (u && typeof u === "object" && u._id && u.username) {
        contactsMap.set(u._id, u);
      }
    });
    return Array.from(contactsMap.values());
  }, [currentUser]);

  // 2. 온라인 유저 실시간 구독
  useEffect(() => {
    const unsubscribe = subscribeOnlineUsers((users) => {
      setOnlineUsers(users);
    });
    return () => unsubscribe();
  }, []);

  // 3. 현재 대화방 소켓 채널 입장/퇴장
  useEffect(() => {
    const s = getSocket();
    if (!s || !activeChatId) return;

    s.emit("join_room", activeChatId);
    console.log("[Socket] Joined room:", activeChatId);

    return () => {
      s.emit("leave_room", activeChatId);
      console.log("[Socket] Left room:", activeChatId);
    };
  }, [activeChatId]);

  // 4. 활성화된 대화방의 실시간 새 메시지 감지 및 캐시 추가
  useEffect(() => {
    const s = getSocket();
    if (!s || !activeChatId) return;

    const handleNewMessage = (msg: any) => {
      console.log("[Socket] New message in room:", msg);
      queryClient.setQueryData(
        ["chatMessages", activeChatId],
        (oldMessages: any[] = []) => {
          if (oldMessages.some((m) => m._id === msg._id)) {
            return oldMessages;
          }
          return [...oldMessages, msg];
        },
      );
      queryClient.invalidateQueries({ queryKey: ["chatRooms"] });
    };

    s.on("new_message", handleNewMessage);
    return () => {
      s.off("new_message", handleNewMessage);
    };
  }, [activeChatId, queryClient]);

  // 5. 대화방 외부 신규 메시지 실시간 알림은 이제 전역 ChatProvider에서 세련된 인앱 토스트 배너로 처리합니다.

  // 화면 포커스 시 대화방 목록 갱신
  useFocusEffect(
    useCallback(() => {
      refetchRooms();
    }, [refetchRooms]),
  );

  const activeChatRoom = chatRooms.find(
    (room: any) => room._id === activeChatId,
  );
  const otherUser = activeChatRoom?.otherUser || newChatRecipient;

  // 새 대화방 시작하기 클릭 시
  const handleStartChat = (contact: any) => {
    const existingRoom = chatRooms.find(
      (room: any) => room.otherUser?._id === contact._id,
    );

    if (existingRoom) {
      setActiveChatId(existingRoom._id);
      setNewChatRecipient(null);
    } else {
      setNewChatRecipient(contact);
      setActiveChatId(null);
    }
    setIsNewChatModalVisible(false);
  };

  // 대화방 삭제 (롱 프레스)
  const handleLongPressRoom = (room: any) => {
    const name =
      `${room.otherUser?.firstName || ""} ${room.otherUser?.lastName || ""}`.trim() ||
      room.otherUser?.username;
    Alert.alert(
      "대화방 삭제",
      `${name}님과의 대화방을 삭제하시겠습니까?\n이전 메시지가 모두 삭제됩니다.`,
      [
        { text: "취소", style: "cancel" },
        {
          text: "삭제",
          style: "destructive",
          onPress: () => {
            deleteRoomMutation.mutate(room._id, {
              onSuccess: () => {
                if (activeChatId === room._id) {
                  setActiveChatId(null);
                }
              },
            });
          },
        },
      ],
    );
  };

  // 메시지 전송
  const handleSendMessage = () => {
    if (!inputText.trim() || (!activeChatId && !newChatRecipient)) return;

    const messageText = inputText.trim();
    setInputText("");

    const recipientId = activeChatId
      ? activeChatRoom?.otherUser?._id
      : newChatRecipient?._id;

    if (!recipientId) return;

    sendMessageMutation.mutate(
      { recipientId, text: messageText },
      {
        onSuccess: (data) => {
          if (!activeChatId && data.roomId) {
            setActiveChatId(data.roomId);
            setNewChatRecipient(null);
          }
          setTimeout(() => {
            scrollViewRef.current?.scrollToEnd({ animated: true });
          }, 150);
        },
      },
    );
  };

  // 메시지 데이터가 오거나 대화방이 바뀔 때 스크롤 처리
  useEffect(() => {
    if (activeChatId || newChatRecipient) {
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 150);
    }
  }, [activeChatId, messages, newChatRecipient]);

  if (isUserLoading || (isRoomsLoading && chatRooms.length === 0)) {
    return (
      <View className="items-center justify-center flex-1 bg-slate-50 dark:bg-slate-950">
        <ActivityIndicator size="large" color="#0ea5e9" />
      </View>
    );
  }

  const showDetailView = activeChatId || newChatRecipient;

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{ flex: 1, backgroundColor: isDark ? "#020617" : "#f8fafc" }}
    >
      <StatusBar style={isDark ? "light" : "dark"} />

      {showDetailView ? (
        <ChatRoomDetail
          otherUser={otherUser}
          onlineUsers={onlineUsers}
          messages={messages}
          currentUser={currentUser}
          isMessagesLoading={isMessagesLoading}
          inputText={inputText}
          setInputText={setInputText}
          onSendMessage={handleSendMessage}
          isSendPending={sendMessageMutation.isPending}
          onBack={() => {
            setActiveChatId(null);
            setNewChatRecipient(null);
            refetchRooms();
          }}
          scrollViewRef={scrollViewRef}
          isDark={isDark}
        />
      ) : (
        <ChatRoomList
          chatRooms={chatRooms}
          filteredChatRooms={filteredChatRooms}
          onlineUsers={onlineUsers}
          searchInputValue={searchInputValue}
          setSearchInputValue={setSearchInputValue}
          onSearch={handleSearch}
          onClearSearch={handleClearSearch}
          isRefreshing={isRefreshing}
          onRefresh={handleRefresh}
          onSelectRoom={setActiveChatId}
          onLongPressRoom={handleLongPressRoom}
          onOpenNewChat={() => setIsNewChatModalVisible(true)}
          toggleColorScheme={toggleColorScheme}
          isDark={isDark}
        />
      )}

      {/* 새 대화방 모달 */}
      <NewChatModal
        visible={isNewChatModalVisible}
        onClose={() => setIsNewChatModalVisible(false)}
        followingList={followingList}
        onStartChat={handleStartChat}
        onlineUsers={onlineUsers}
        isDark={isDark}
      />
    </SafeAreaView>
  );
};

export default Messages;
