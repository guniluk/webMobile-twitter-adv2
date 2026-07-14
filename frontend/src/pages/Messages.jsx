/* eslint-disable react-hooks/set-state-in-effect */
import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Mail,
  Search,
  MessageSquarePlus,
  Send,
  ArrowLeft,
  Trash2,
  AlertCircle,
  X,
} from "lucide-react";
import { Layout } from "../components/Layout";
import {
  useChatRooms,
  useChatMessages,
  useSendMessage,
  useDeleteChatRoom,
} from "../hooks/useMessages";
import { useCurrentUser } from "../hooks/useUserProfile";
import { getSocket } from "../utils/socket";
import { formatTimeAgo } from "../utils/formatTimeAgo";
import { useQueryClient } from "@tanstack/react-query";
import { useNotificationStore } from "../store/notificationStore";
import { useOnlineStore } from "../store/onlineStore";
import { Avatar } from "../components/Avatar";

export default function Messages() {
  const queryClient = useQueryClient();
  const { data: currentUser } = useCurrentUser();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryRecipientId = searchParams.get("recipientId");

  const [selectedRoomId, setSelectedRoomId] = useState(null);
  const [activeChatUser, setActiveChatUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchInputValue, setSearchInputValue] = useState("");
  const [newChatModalOpen, setNewChatModalOpen] = useState(false);
  const [inputText, setInputText] = useState("");

  const onlineIds = useOnlineStore((state) => state.onlineIds);

  const setActiveRecipientId = useNotificationStore(
    (state) => state.setActiveRecipientId,
  );

  // 현재 활성 채팅 상대방 ID를 전역 스토어에 동기화
  useEffect(() => {
    if (activeChatUser?._id) {
      setActiveRecipientId(activeChatUser._id);
    } else {
      setActiveRecipientId(null);
    }
    return () => {
      setActiveRecipientId(null);
    };
  }, [activeChatUser?._id, setActiveRecipientId]);

  const messagesEndRef = useRef(null);

  // APIs
  const { data: chatRooms = [], isLoading: isRoomsLoading } =
    useChatRooms(searchQuery);
  const { data: messages = [], isLoading: isMessagesLoading } =
    useChatMessages(selectedRoomId);
  const sendMessageMutation = useSendMessage();
  const deleteRoomMutation = useDeleteChatRoom();

  // Socket 구동 및 온라인 유저 감지는 useOnlineStore에서 통합 관리합니다.

  // 대화방에 들어가 있을 때 소켓 join_room / leave_room 및 실시간 new_message 감지
  useEffect(() => {
    const socket = getSocket();
    if (!socket || !selectedRoomId) return;

    socket.emit("join_room", selectedRoomId);
    console.log(`[Socket] Joined chat room: ${selectedRoomId}`);

    const handleNewMessage = (msg) => {
      // 해당 방의 메시지 쿼리 데이터를 즉시 수동 갱신
      queryClient.setQueryData(
        ["chatMessages", selectedRoomId],
        (oldMessages = []) => {
          // 중복 방지
          if (oldMessages.some((m) => m._id === msg._id)) return oldMessages;
          return [...oldMessages, msg];
        },
      );
      // 대화방 리스트도 갱신
      queryClient.invalidateQueries({ queryKey: ["chatRooms"] });
    };

    socket.on("new_message", handleNewMessage);

    return () => {
      socket.emit("leave_room", selectedRoomId);
      socket.off("new_message", handleNewMessage);
      console.log(`[Socket] Left chat room: ${selectedRoomId}`);
    };
  }, [selectedRoomId, queryClient]);

  // 대화방 외부 신규 메시지는 전역 SocketConnectionHandler에서 통합 제어 및 갱신합니다.

  // 스크롤 하단 이동
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isMessagesLoading]);

  // 외부(예: 온라인 유저 클릭)에서 채팅방 생성/이동 요청이 들어올 때 처리
  useEffect(() => {
    if (queryRecipientId && currentUser && chatRooms.length > 0) {
      // 이미 해당 유저와의 방이 존재하는지 확인
      const existingRoom = chatRooms.find(
        (room) => room.otherUser?._id === queryRecipientId,
      );

      if (existingRoom) {
        setSelectedRoomId(existingRoom._id);
        setActiveChatUser(existingRoom.otherUser);
        // query parameter 제거
        setSearchParams({});
      } else {
        // 아직 대화방이 없으면 UI상 가상 유저 상태로 세팅하고 메시지 전송 시 자동 생성되도록 유도
        setActiveChatUser({
          _id: queryRecipientId,
          username: searchParams.get("username"),
          firstName: searchParams.get("firstName"),
          lastName: searchParams.get("lastName"),
        });
        setSelectedRoomId(null);
        setSearchParams({});
      }
    }
  }, [queryRecipientId, chatRooms, currentUser, setSearchParams, searchParams]);

  const handleSearch = (e) => {
    e.preventDefault();
    setSearchQuery(searchInputValue);
  };

  const handleClearSearch = () => {
    setSearchInputValue("");
    setSearchQuery("");
  };

  const handleSelectRoom = (room) => {
    setSelectedRoomId(room._id);
    setActiveChatUser(room.otherUser);
  };

  const handleDeleteRoom = (e, roomId) => {
    e.stopPropagation();
    if (window.confirm("정말 이 대화방과 모든 메시지를 삭제하시겠습니까?")) {
      deleteRoomMutation.mutate(roomId, {
        onSuccess: () => {
          if (selectedRoomId === roomId) {
            setSelectedRoomId(null);
            setActiveChatUser(null);
          }
        },
      });
    }
  };

  const handleSend = () => {
    if (!inputText.trim() || !activeChatUser?._id) return;

    sendMessageMutation.mutate(
      { recipientId: activeChatUser._id, text: inputText.trim() },
      {
        onSuccess: (data) => {
          setInputText("");
          if (!selectedRoomId && data.roomId) {
            // 새로 생성된 방 ID 적용
            setSelectedRoomId(data.roomId);
          }
          queryClient.invalidateQueries({ queryKey: ["chatRooms"] });
        },
      },
    );
  };

  const handleStartNewChat = (contact) => {
    setNewChatModalOpen(false);
    // 이미 존재하는 방인지 체크
    const existing = chatRooms.find((r) => r.otherUser?._id === contact._id);
    if (existing) {
      setSelectedRoomId(existing._id);
      setActiveChatUser(existing.otherUser);
    } else {
      setSelectedRoomId(null);
      setActiveChatUser(contact);
    }
  };

  const isOnline = (userId) => onlineIds.includes(userId);

  return (
    <Layout>
      <div className="flex h-screen min-w-0 bg-slate-950/20 text-slate-100">
        {/* 1. Chat Rooms Column (왼쪽) */}
        <div
          className={`${
            selectedRoomId || activeChatUser ? "hidden md:flex" : "flex"
          } flex-col w-full md:w-80 shrink-0 border-r border-slate-800 h-full`}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-slate-800">
            <h1 className="text-xl font-black text-white">쪽지</h1>
            <button
              onClick={() => setNewChatModalOpen(true)}
              className="p-2 transition rounded-full hover:bg-slate-800 text-sky-500 active:scale-95"
              title="새 대화 만들기"
            >
              <MessageSquarePlus className="w-5 h-5" />
            </button>
          </div>

          {/* Search */}
          <form
            onSubmit={handleSearch}
            className="p-3 border-b border-slate-850"
          >
            <div className="relative">
              <input
                type="text"
                placeholder="대화방 및 사용자 검색..."
                value={searchInputValue}
                onChange={(e) => setSearchInputValue(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 focus:border-sky-500 text-xs text-slate-150 pl-9 pr-8 py-2.5 rounded-full focus:outline-none transition"
              />
              <Search className="absolute w-4 h-4 left-3 top-3 text-slate-500" />
              {searchInputValue && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="absolute right-3 top-2.5 text-xs text-slate-500 hover:text-white"
                >
                  취소
                </button>
              )}
            </div>
          </form>

          {/* Rooms Scroll List */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-850">
            {isRoomsLoading ? (
              <div className="flex justify-center py-10">
                <span className="loading loading-spinner loading-md text-sky-500"></span>
              </div>
            ) : chatRooms.length === 0 ? (
              <div className="px-6 py-20 text-center">
                <Mail className="w-10 h-10 mx-auto mb-3 text-slate-700" />
                <p className="text-xs leading-relaxed text-slate-500">
                  대화방이 존재하지 않습니다.
                  <br />
                  새로운 메시지를 작성해보세요!
                </p>
              </div>
            ) : (
              chatRooms.map((room) => {
                const other = room.otherUser || {};
                const name =
                  `${other.firstName || ""} ${other.lastName || ""}`.trim() ||
                  other.username;
                const active = selectedRoomId === room._id;

                return (
                  <div
                    key={room._id}
                    onClick={() => handleSelectRoom(room)}
                    className={`flex items-center gap-3 p-4 hover:bg-slate-900/40 cursor-pointer transition relative group ${
                      active
                        ? "bg-slate-900/35 border-l-4 border-sky-500 pl-3"
                        : ""
                    }`}
                  >
                    {/* Avatar with Online Ring */}
                    <Avatar user={other} size="h-11 w-11" />

                    {/* Meta info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between mb-1">
                        <span className="text-sm font-bold text-white truncate max-w-30">
                          {name}
                        </span>
                        <span className="text-[10px] text-slate-500 shrink-0">
                          {formatTimeAgo(room.lastMessageAt)}
                        </span>
                      </div>
                      <p
                        className={`text-xs truncate ${
                          room.unread
                            ? "text-white font-bold"
                            : "text-slate-400"
                        }`}
                      >
                        {room.lastMessage}
                      </p>
                    </div>

                    {/* Delete Room Hover Action */}
                    <button
                      onClick={(e) => handleDeleteRoom(e, room._id)}
                      className="absolute p-1 transition rounded-full opacity-0 right-3 top-4 text-slate-600 hover:text-red-500 hover:bg-slate-850 group-hover:opacity-100"
                      title="대화방 삭제"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    {room.unread && (
                      <span className="absolute w-2 h-2 bg-red-500 rounded-full left-2 top-2"></span>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* 2. Messages Detail Column (오른쪽) */}
        <div
          className={`${
            selectedRoomId || activeChatUser ? "flex" : "hidden md:flex"
          } flex-1 flex-col h-full min-w-0 bg-slate-950/40`}
        >
          {activeChatUser ? (
            <div className="relative flex flex-col h-full">
              {/* Detail Header */}
              <div className="sticky top-0 z-10 flex items-center px-4 py-3 border-b bg-slate-950/70 border-slate-800 backdrop-blur-md">
                {/* Back button (Mobile Only) */}
                <button
                  onClick={() => {
                    setSelectedRoomId(null);
                    setActiveChatUser(null);
                  }}
                  className="p-1.5 mr-2 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white md:hidden active:scale-95 transition"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>

                {/* Other User Info */}
                <Avatar user={activeChatUser} size="h-9 w-9" className="mr-3" />
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-bold text-white truncate">
                    {activeChatUser.firstName} {activeChatUser.lastName}
                  </h3>
                  <span className="text-[10px] text-slate-500 block">
                    {isOnline(activeChatUser._id) ? "● 온라인" : "○ 오프라인"}
                  </span>
                </div>
              </div>

              {/* Chat Feed */}
              <div className="flex-1 p-4 space-y-4 overflow-y-auto">
                {isMessagesLoading && selectedRoomId ? (
                  <div className="flex justify-center py-20">
                    <span className="loading loading-spinner loading-md text-sky-500"></span>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="py-20 text-center">
                    <p className="text-sm text-slate-500">
                      아직 메시지가 없습니다. 메시지를 보내 대화를 시작해보세요!
                    </p>
                  </div>
                ) : (
                  messages.map((message) => {
                    const isMe = message.sender?._id === currentUser?._id;
                    const dateObj = new Date(message.createdAt);
                    const msgTime = isNaN(dateObj.getTime())
                      ? ""
                      : dateObj.toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        });

                    return (
                      <div
                        key={message._id}
                        className={`flex items-end gap-2 ${isMe ? "justify-end" : "justify-start"}`}
                      >
                        {/* Avatar for other user */}
                        {!isMe && (
                          <Avatar
                            user={activeChatUser}
                            size="h-7 w-7"
                            showStatus={false}
                          />
                        )}

                        <div className="max-w-[70%] flex flex-col">
                          <div
                            className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed wrap-break-word shadow-md ${
                              isMe
                                ? "bg-sky-500 text-white rounded-br-none"
                                : "bg-slate-800 text-slate-100 rounded-bl-none border border-slate-700/50"
                            }`}
                          >
                            {message.text}
                          </div>
                          <span
                            className={`text-[9px] text-slate-500 mt-1 ${
                              isMe ? "text-right" : "text-left"
                            }`}
                          >
                            {msgTime}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input Footer */}
              <div className="sticky bottom-0 flex items-center gap-3 p-4 border-t border-slate-800 bg-slate-950/50">
                <input
                  type="text"
                  placeholder="메시지 입력..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSend()}
                  className="flex-1 px-4 py-3 text-sm transition border rounded-full bg-slate-900 border-slate-850 focus:border-sky-500 text-slate-100 focus:outline-none"
                />
                <button
                  onClick={handleSend}
                  disabled={!inputText.trim() || sendMessageMutation.isPending}
                  className={`p-3 rounded-full transition active:scale-95 shrink-0 ${
                    inputText.trim()
                      ? "bg-sky-500 hover:bg-sky-600 text-white"
                      : "bg-slate-850 text-slate-500 cursor-not-allowed"
                  }`}
                >
                  <Send className="h-4.5 w-4.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center flex-1 p-8 text-center">
              <div className="p-5 mb-4 border rounded-full bg-slate-900 border-slate-800 animate-bounce">
                <Mail className="w-10 h-10 text-sky-500" />
              </div>
              <h2 className="mb-1 text-lg font-black text-white">
                메시지 선택하기
              </h2>
              <p className="max-w-xs text-xs leading-relaxed text-slate-500">
                기존의 대화창을 선택하거나, 새로운 대화를 시작하여 친구들에게
                메시지를 보내보세요.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 3. New Chat Modal (새 메시지 대화 상대 선택 모달) */}
      {newChatModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-md max-h-[75vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-800">
              <h3 className="text-lg font-bold text-white">대화 상대 선택</h3>
              <button
                onClick={() => setNewChatModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />{" "}
                {/* 아, X 아이콘을 위해 lucide X 아이콘 import 필요 */}
              </button>
            </div>

            {/* Following List */}
            <div className="flex-1 p-4 space-y-2 overflow-y-auto">
              {!currentUser?.following || currentUser.following.length === 0 ? (
                <div className="px-4 py-16 text-center">
                  <AlertCircle className="w-10 h-10 mx-auto mb-3 text-slate-650" />
                  <p className="text-sm leading-relaxed text-slate-500">
                    대화할 수 있는 상대가 없습니다.
                    <br />
                    친구들을 먼저 팔로우해 보세요!
                  </p>
                </div>
              ) : (
                currentUser.following.map((contact) => {
                  const name =
                    `${contact.firstName || ""} ${contact.lastName || ""}`.trim() ||
                    contact.username;

                  return (
                    <div
                      key={contact._id}
                      onClick={() => handleStartNewChat(contact)}
                      className="flex items-center gap-3 p-3 transition border cursor-pointer rounded-2xl border-slate-850 hover:bg-slate-900"
                    >
                      <Avatar user={contact} size="h-10 w-10" />
                      <div className="flex flex-col min-w-0">
                        <span className="text-sm font-bold text-white truncate">
                          {name}
                        </span>
                        <span className="text-xs truncate text-slate-550">
                          @{contact.username}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}

// X 아이콘을 import 목록에 추가해야 하므로 나중에 코드 작성 시 import 구문 수정 예정. (이미 import에 X가 있으나 아래에서 New Chat Modal에 닫기 버튼으로 사용)
