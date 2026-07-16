import { useEffect, useRef } from "react";
import { useAuth } from "@clerk/clerk-react";
import { useQueryClient } from "@tanstack/react-query";

import { useCurrentUser } from "../hooks/useUserProfile";
import { connectSocket, disconnectSocket, getSocket } from "../utils/socket";
import { useNotificationStore } from "../store/notificationStore";
import { useApiClient, userApi } from "../utils/api";
import { useOnlineStore } from "../store/onlineStore";

export default function SocketConnectionHandler({ children }) {
  const { isSignedIn } = useAuth();
  const queryClient = useQueryClient();
  const { data: currentUser } = useCurrentUser();
  const api = useApiClient();

  const addUnreadSender = useNotificationStore(
    (state) => state.addUnreadSender,
  );
  const activeRecipientId = useNotificationStore(
    (state) => state.activeRecipientId,
  );

  // Zustand 스토어 바인딩
  const onlineIds = useOnlineStore((state) => state.onlineIds);
  const setOnlineIds = useOnlineStore((state) => state.setOnlineIds);
  const setOnlineUsersData = useOnlineStore((state) => state.setOnlineUsersData);
  const setLoading = useOnlineStore((state) => state.setLoading);
  const prevIdsRef = useRef([]);

  // activeRecipientId가 변경될 때 소켓을 끊지 않고 최신 값을 리스너에서 참조하기 위해 ref 사용
  const activeRecipientIdRef = useRef(activeRecipientId);
  useEffect(() => {
    activeRecipientIdRef.current = activeRecipientId;
  }, [activeRecipientId]);

  // 로그인 완료 시 유저 정보 즉시 무효화하여 최신 데이터 로드
  useEffect(() => {
    if (isSignedIn) {
      console.log(
        "[Auth] User signed in on Web, invalidating currentUser query...",
      );
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });
    }
  }, [isSignedIn, queryClient]);

  // 온라인 유저 ID 목록이 변경될 때마다 상세 데이터를 fetch (자신 제외)
  useEffect(() => {
    if (!currentUser?._id) {
      setOnlineUsersData([]);
      return;
    }

    const filteredIds = onlineIds.filter((id) => id !== currentUser._id).sort();
    
    // 이전 온라인 아이디들과 배열 원소가 완전히 일치하는지 비교
    const isSame =
      prevIdsRef.current.length === filteredIds.length &&
      prevIdsRef.current.every((val, index) => val === filteredIds[index]);

    if (isSame) return; // 동일하다면 API 호출 스킵
    prevIdsRef.current = filteredIds;

    const fetchUsers = async () => {
      if (filteredIds.length === 0) {
        setOnlineUsersData([]);
        return;
      }

      setLoading(true);
      try {
        const response = await userApi.getUsersByIds(api, filteredIds);
        setOnlineUsersData(response.data.users || []);
      } catch (err) {
        console.error('Error fetching online user details:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, [onlineIds, currentUser?._id, api, setOnlineUsersData, setLoading]);

  // 로그인 상태 및 유저 정보 로드 완료 시 전역 소켓 연결 관리
  useEffect(() => {
    if (isSignedIn && currentUser?._id) {
      connectSocket(currentUser._id);

      // 브라우저 포커스 감지 리스너 (탭 전환 후 복귀 시 끊어진 소켓 자동 재연결)
      const handleFocus = () => {
        console.log("[Socket] Web page focused, verifying connection...");
        connectSocket(currentUser._id);
      };

      window.addEventListener("focus", handleFocus);

      // 전역 메시지 수신 감지 (온라인 사용자 옆 비행기 아이콘 및 실시간 챗 갱신)
      const socket = getSocket();
      let handleNotification;
      let handleOnlineUsers;

      if (socket) {
        // 1. 온라인 유저 갱신 리스너 등록
        handleOnlineUsers = (users) => {
          setOnlineIds(users);
        };
        socket.on("get_online_users", handleOnlineUsers);

        // 2. 알림 리스너 등록
        handleNotification = (data) => {
          const senderId = data.message?.sender?._id;
          if (senderId) {
            console.log(
              "[Socket] Global message notification received from:",
              senderId,
            );

            // 1. Zustand 스토어에 미확인 알림 발신자 추가
            addUnreadSender(senderId);

            // 2. 쪽지함 목록 갱신
            queryClient.invalidateQueries({ queryKey: ["chatRooms"] });

            // 3. 현재 열려 있는 활성 채팅방의 메시지인 경우, 실시간 피드도 무효화하여 자동 갱신
            if (activeRecipientIdRef.current === senderId) {
              queryClient.invalidateQueries({
                queryKey: ["chatMessages", data.roomId],
              });
            }
          }
        };
        socket.on(
          `new_message_notification_${currentUser._id}`,
          handleNotification,
        );
      }

      return () => {
        window.removeEventListener("focus", handleFocus);
        if (socket) {
          if (handleOnlineUsers) {
            socket.off("get_online_users", handleOnlineUsers);
          }
          if (handleNotification) {
            socket.off(
              `new_message_notification_${currentUser._id}`,
              handleNotification,
            );
          }
        }
        disconnectSocket();
        setOnlineIds([]); // 오프라인 시 온라인 유저 리스트 초기화
      };
    } else {
      disconnectSocket();
      setOnlineIds([]);
    }
  }, [
    isSignedIn,
    currentUser?._id,
    addUnreadSender,
    queryClient,
    setOnlineIds,
  ]);

  return children;
}
