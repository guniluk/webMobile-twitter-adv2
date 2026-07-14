import { useEffect } from "react";
import { useAuth } from "@clerk/clerk-react";
import { useQueryClient } from "@tanstack/react-query";
import { useCurrentUser } from "../hooks/useUserProfile";
import { connectSocket, disconnectSocket, getSocket } from "../utils/socket";
import { useNotificationStore } from "../store/notificationStore";

export default function SocketConnectionHandler({ children }) {
  const { isSignedIn } = useAuth();
  const queryClient = useQueryClient();
  const { data: currentUser } = useCurrentUser();
  const addUnreadSender = useNotificationStore(
    (state) => state.addUnreadSender,
  );
  const activeRecipientId = useNotificationStore(
    (state) => state.activeRecipientId,
  );

  // 로그인 완료 시 유저 정보 즉시 무효화하여 최신 데이터 로드
  useEffect(() => {
    if (isSignedIn) {
      console.log(
        "[Auth] User signed in on Web, invalidating currentUser query...",
      );
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });
    }
  }, [isSignedIn, queryClient]);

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
      if (socket) {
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
            if (activeRecipientId === senderId) {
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
        if (socket && handleNotification) {
          socket.off(
            `new_message_notification_${currentUser._id}`,
            handleNotification,
          );
        }
        disconnectSocket();
      };
    } else {
      disconnectSocket();
    }
  }, [
    isSignedIn,
    currentUser?._id,
    addUnreadSender,
    activeRecipientId,
    queryClient,
  ]);

  return children;
}
