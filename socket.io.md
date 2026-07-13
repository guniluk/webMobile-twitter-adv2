# Socket.io 실시간 상태 및 데이터 관리 완벽 가이드 💬

본 문서는 **Node.js 백엔드**와 **프론트엔드(React 웹, React Native 모바일)** 환경에서 `Socket.io` 라이브러리를 활용하여 실시간 양방향 통신, 사용자 온라인/오프라인 상태 감지, 그리고 실시간 메시지 전파를 구현하는 방법을 처음부터 끝까지 쉽고 명확하게 설명합니다.

---

## 1. Socket.io 통신 흐름 개요

Socket.io는 클라이언트와 서버 간의 **낮은 지연 시간(Low latency)** 및 **양방향 이벤트 기반 통신**을 가능하게 해 줍니다.

- **Fallback(폴링 우선)**: 최초 연결 시 HTTP Polling으로 안전하게 핸드셰이크를 완료한 후 WebSocket 프로토콜로 자동 업그레이드하여 네트워크 장벽을 우회합니다.
- **이벤트 기반**: REST API(Request-Response)와 달리, 서로 이름을 정해둔 이벤트를 발행(emit)하고 수신(on)하는 형태로 실시간 동기화를 달성합니다.

```
       [Client: Web / Mobile]                     [Backend Server]
                  │                                       │
                  │ ─── 1. register_user(userId) ───────> │ (onlineUsers 세트에 등록)
                  │ <── 2. get_online_users(목록 전송) ── │ (모든 접속자에게 브로드캐스트)
                  │                                       │
                  │ ─── 3. join_room(roomId) ───────────> │ (대화방 소켓 Room 조인)
                  │                                       │
                  │ <── 4. new_message (실시간 수신) ─── │ (해당 Room 내 발송 전파)
```

---

## 2. 백엔드 (Node.js + Express) 실시간 구축

백엔드 서버에서는 Express HTTP 서버를 Socket.io로 래핑하여 특정 포트에서 실시간 커넥션을 수신합니다.

### 2.1 패키지 설치

```bash
npm install socket.io
```

### 2.2 HTTP 서버 바인딩 및 소켓 마운트 (`server.js`)

```javascript
import express from "express";
import http from "http";
import { Server } from "socket.io";

const app = express();
const server = http.createServer(app);

// Socket.io 서버 초기화 및 CORS 구성
const io = new Server(server, {
  cors: {
    origin: "*", // 프론트엔드 도메인에 맞춰 주소를 한정하는 것이 보안상 안전합니다.
    methods: ["GET", "POST"],
  },
});

// Express Controller 등에서 io 인스턴스를 가져다 쓸 수 있도록 설정
app.set("io", io);

// 접속 중인 사용자 매핑 테이블 및 온라인 유저 Set
const userSockets = {}; // { userId: socketId }
const onlineUsers = new Set(); // [userId1, userId2, ...]

io.on("connection", (socket) => {
  console.log("새 소켓 연결:", socket.id);

  // 1. 유저 온라인 등록 이벤트
  socket.on("register_user", (userId) => {
    if (!userId) return;
    socket.userId = userId;
    userSockets[userId] = socket.id;
    onlineUsers.add(userId);

    console.log(`유저 온라인 등록: ${userId}`);
    // 대전제: 실시간 온라인 유저 목록을 모든 클라이언트에 브로드캐스트
    io.emit("get_online_users", Array.from(onlineUsers));
  });

  // 2. 특정 1:1 대화방 입장 (소켓 룸 조인)
  socket.on("join_room", (roomId) => {
    if (!roomId) return;
    socket.join(roomId);
    console.log(`소켓 ${socket.id} 대화방 입장: ${roomId}`);
  });

  // 3. 특정 1:1 대화방 퇴장 (소켓 룸 해제)
  socket.on("leave_room", (roomId) => {
    if (!roomId) return;
    socket.leave(roomId);
    console.log(`소켓 ${socket.id} 대화방 퇴장: ${roomId}`);
  });

  // 4. 소켓 연결 해제 (오프라인 처리)
  socket.on("disconnect", () => {
    console.log("소켓 연결 해제:", socket.id);
    if (socket.userId) {
      delete userSockets[socket.userId];
      onlineUsers.delete(socket.userId);
      // 오프라인 변경 사항을 실시간 브로드캐스트
      io.emit("get_online_users", Array.from(onlineUsers));
    }
  });
});

// Vercel 등 서버리스 환경이 아닌 독자 실행 노드 환경에서만 포트를 오픈합니다.
const PORT = process.env.PORT || 5001;
server.listen(PORT, () => {
  console.log(`실시간 백엔드 서버 가동 중: 포트 ${PORT}`);
});
```

### 2.3 API 컨트롤러에서 실시간 메시지 밀어주기

메시지가 DB에 정상 저장된 후, 대화방을 보고 있는 상대방에게 실시간 소켓 이벤트를 발송해 줍니다.

```javascript
// message.controller.js 예시
export const sendMessage = async (req, res) => {
  const io = req.app.get("io");
  const { recipientId, text } = req.body;
  const senderId = req.user.id; // 로그인한 내 정보

  // 1. 데이터베이스(MongoDB 등)에 메시지 저장 처리
  const newMessage = await Message.create({
    sender: senderId,
    recipient: recipientId,
    text,
    roomId: req.body.roomId,
  });

  // 2. 해당 대화방에 들어가 있는 유저들에게 실시간 새 메시지 전파
  io.to(newMessage.roomId).emit("new_message", newMessage);

  // 3. 대화방 외부에 머물러 있는 상대방(수신자)에게 "새 메시지 알림 배너" 실시간 푸시
  io.emit(`new_message_notification_${recipientId}`, {
    roomId: newMessage.roomId,
    message: newMessage,
  });

  res.status(201).json(newMessage);
};
```

---

## 3. 모바일 프론트엔드 (React Native / Expo) 연동

모바일 환경은 백그라운드 전환, 네트워크 유실 등이 잦으므로 **재연결 제약 가드** 및 **포그라운드 복귀 감지**가 필수적입니다.

### 3.1 패키지 설치

```bash
npm install socket.io-client
```

### 3.2 싱글톤 소켓 매니저 구현 (`socket.ts`)

여러 화면에서 소켓 인스턴스를 공유하고 온라인 상태 리스트를 편하게 구독할 수 있도록 헬퍼 함수를 구축합니다.

```typescript
import { io, Socket } from "socket.io-client";

const SOCKET_URL = "[IP_ADDRESS]"; // 내 PC의 실제 사설 IP 주소 기술 (localhost 금지)

let socket: Socket | null = null;
let onlineUsers: string[] = [];
const listeners = new Set<(users: string[]) => void>();

// 1. 온라인 유저 실시간 구독 패턴 (여러 컴포넌트에서 상태 공유)
export const subscribeOnlineUsers = (callback: (users: string[]) => void) => {
  listeners.add(callback);
  callback(onlineUsers); // 즉시 현재 캐시된 목록 제공
  return () => {
    listeners.delete(callback);
  };
};

// 2. 소켓 생성 및 옵션 제약
export const getSocket = (): Socket => {
  if (!socket && SOCKET_URL) {
    socket = io(SOCKET_URL, {
      transports: ["polling", "websocket"], // 폴링 핸드셰이크 우선 성립 후 웹소켓 업그레이드
      autoConnect: false,
      forceNew: true,
      reconnection: true,
      reconnectionAttempts: 3, // 서버가 오프라인일 때 무한 재시도로 인한 과부하 및 로그 도배 방지
      reconnectionDelay: 10000, // 재접속 시도 텀 (10초)
      timeout: 8000,
    });

    socket.on("connect", () => {
      console.log("[Socket] 서버 연결 성공. ID:", socket?.id);
    });

    socket.on("connect_error", (err) => {
      // 디바이스 전체 화면을 가리는 console.error 대신 일반 로그로 출력
      console.log("[Socket] 연결 실패 (대기 중):", err.message);
    });

    // 백엔드로부터 온라인 유저 목록을 수신하여 모든 구독자 컴포넌트에 전파
    socket.on("get_online_users", (users: string[]) => {
      onlineUsers = users;
      listeners.forEach((listener) => listener(users));
    });
  }
  return socket as Socket;
};

// 3. 소켓 활성화 및 사용자 계정 등록
export const connectSocket = (userId: string) => {
  const s = getSocket();
  if (s) {
    if (!s.connected) s.connect();
    s.emit("register_user", userId);
  }
};

// 4. 소켓 완전히 닫기
export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
```

### 3.3 최상위 레이아웃에서의 전역 로그인 & 백그라운드 관리 (`_layout.tsx`)

사용자가 앱을 켜면 백그라운드 상태 변화에 따라 소켓을 자동으로 맺고 끊어 줍니다.

```tsx
import React, { useEffect } from "react";
import { AppState, AppStateStatus } from "react-native";
import { connectSocket, disconnectSocket } from "../utils/socket";
import { useCurrentUser } from "../hooks/useUserProfile";

export default function InitialLayout() {
  const { data: currentUser } = useCurrentUser();

  useEffect(() => {
    if (currentUser?._id) {
      // 1. 즉시 소켓 가동
      connectSocket(currentUser._id);

      // 2. 앱이 백그라운드에서 다시 켜질 때 소켓 끊김 자동 복구 및 유효성 체크
      const handleAppStateChange = (nextAppState: AppStateStatus) => {
        if (nextAppState === "active") {
          console.log(
            "[Socket] 포그라운드 복귀로 소켓 접속상태를 재보증합니다.",
          );
          connectSocket(currentUser._id);
        }
      };

      const subscription = AppState.addEventListener(
        "change",
        handleAppStateChange,
      );

      return () => {
        subscription.remove();
        disconnectSocket();
      };
    } else {
      disconnectSocket();
    }
  }, [currentUser?._id]);

  return <StackLayout />;
}
```

### 3.4 대화방 내에서의 실시간 렌더링 (`messages.tsx`)

현재 띄워둔 대화방에서 소켓 룸에 조인하고, 실시간 수신된 데이터를 로컬 리액트 쿼리 캐시에 직접 합쳐 즉각 반영합니다.

```tsx
import React, { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getSocket } from "../../utils/socket";

const ChatDetailScreen = ({ activeChatId }) => {
  const queryClient = useQueryClient();

  // 1. 대화방 입장/퇴장 소켓 채널 동기화
  useEffect(() => {
    const s = getSocket();
    if (!s || !activeChatId) return;

    s.emit("join_room", activeChatId);

    return () => {
      s.emit("leave_room", activeChatId);
    };
  }, [activeChatId]);

  // 2. 실시간 새 메시지 이벤트 바인딩 및 React Query 캐시 수동 병합
  useEffect(() => {
    const s = getSocket();
    if (!s || !activeChatId) return;

    const handleNewMessage = (msg: any) => {
      // API 폴링 없이 리액트 쿼리의 대화 내용 캐시 데이터에 다이렉트로 결합
      queryClient.setQueryData(
        ["chatMessages", activeChatId],
        (oldMessages: any[] = []) => {
          if (oldMessages.some((m) => m._id === msg._id)) return oldMessages; // 중복 제거
          return [...oldMessages, msg];
        },
      );
    };

    s.on("new_message", handleNewMessage);
    return () => {
      s.off("new_message", handleNewMessage);
    };
  }, [activeChatId, queryClient]);

  return <ChatUI />;
};
```

---

## 4. 웹 프론트엔드 (React + Vite) 연동

웹 브라우저 환경에서는 모바일의 `AppState` 대신 브라우저의 `Tab Focus/Visibility` 상태 및 훅 컴포넌트 생명주기를 기반으로 심플하게 관리합니다.

### 4.1 패키지 설치

```bash
npm install socket.io-client
```

### 4.2 웹용 소켓 프로바이더 구현 (`SocketContext.jsx`)

React Context API를 사용하여 인증 상태와 동기화된 전역 소켓 프로바이더를 설계합니다.

```jsx
import React, { createContext, useContext, useEffect, useState } from "react";
import io from "socket.io-client";

const SocketContext = createContext(null);

export const useSocket = () => useContext(SocketContext);

const SOCKET_SERVER_URL = "http://localhost:5001"; // 로컬 호스트 포트 바인딩

export const SocketProvider = ({ children, currentUser }) => {
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);

  useEffect(() => {
    if (!currentUser?._id) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      return;
    }

    // 소켓 연결 생성
    const newSocket = io(SOCKET_SERVER_URL, {
      transports: ["polling", "websocket"],
      forceNew: true,
    });

    newSocket.emit("register_user", currentUser._id);
    setSocket(newSocket);

    // 온라인 유저 목록 구독
    newSocket.on("get_online_users", (users) => {
      setOnlineUsers(users);
    });

    return () => {
      newSocket.disconnect();
    };
  }, [currentUser?._id]);

  return (
    <SocketContext.Provider value={{ socket, onlineUsers }}>
      {children}
    </SocketContext.Provider>
  );
};
```

---

## 5. 실시간 온/오프라인 아바타 뱃지 UI 예시

사용자가 온라인 상태인지 오프라인 상태인지에 따라 아바타 우측 하단 구석에 **초록색/회색 뱃지**를 오버레이하는 컴포넌트 구현법입니다.

### 5.1 React Native (모바일) 공통 아바타 컴포넌트 (`UserAvatar.tsx`)

```tsx
import React, { useState, useEffect } from "react";
import { View, Image } from "react-native";
import { subscribeOnlineUsers } from "../utils/socket";

interface AvatarProps {
  uri: string;
  userId?: string; // 접속 상태를 확인할 상대방 혹은 본인 유저 ID
  size?: number; // 아바타 크기
}

export const UserAvatar: React.FC<AvatarProps> = ({
  uri,
  userId,
  size = 40,
}) => {
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);

  useEffect(() => {
    if (!userId) return;
    const unsubscribe = subscribeOnlineUsers((users) => {
      setOnlineUsers(users);
    });
    return () => unsubscribe();
  }, [userId]);

  const isOnline = userId ? onlineUsers.includes(userId) : false;
  const badgeSize = Math.max(6, Math.round(size * 0.28)); // 크기에 비례한 뱃지 사이즈

  return (
    <View style={{ width: size, height: size, position: "relative" }}>
      <Image
        source={{ uri }}
        style={{ width: size, height: size, borderRadius: size / 2 }}
      />
      {userId && (
        <View
          style={{
            position: "absolute",
            bottom: -1,
            right: -1,
            width: badgeSize,
            height: badgeSize,
            borderRadius: badgeSize / 2,
            backgroundColor: isOnline ? "#22c55e" : "#94a3b8", // 온라인: 녹색, 오프라인: 회색
            borderWidth: 1.5,
            borderColor: "#ffffff",
          }}
          className="border-white dark:border-slate-900"
        />
      )}
    </View>
  );
};
```

### 5.2 React (Web) 공통 아바타 컴포넌트 (`UserAvatar.jsx`)

```jsx
import React from "react";
import { useSocket } from "../context/SocketContext";

export const UserAvatar = ({ uri, userId, size = 40 }) => {
  const { onlineUsers } = useSocket();
  const isOnline = userId ? onlineUsers.includes(userId) : false;

  return (
    <div
      className="relative inline-block"
      style={{ width: size, height: size }}
    >
      <img
        src={uri}
        alt="avatar"
        className="rounded-full object-cover"
        style={{ width: size, height: size }}
      />
      {userId && (
        <span
          className={`absolute bottom-0 right-0 block rounded-full ring-2 ring-white dark:ring-slate-900 ${
            isOnline ? "bg-green-500" : "bg-slate-400"
          }`}
          style={{
            width: `${Math.max(6, size * 0.25)}px`,
            height: `${Math.max(6, size * 0.25)}px`,
          }}
        />
      )}
    </div>
  );
};
```

---

## 6. 핵심 점검 가이드 (Troubleshooting)

1. **에러 발생: `xhr poll error`**
   - **원인 1**: 모바일 환경에서 백엔드 주소를 `localhost:5001`로 잡았는지 검사하십시오. `localhost` 대신 무조건 PC의 로컬 IP(예: `192.168.0.x`)를 사용해 공유기 대역을 일치시켜야 합니다.
   - **원인 2**: 백엔드가 Vercel 서버리스 등 WebSocket 커넥션을 맺을 수 없는 서버리스 프로덕션 환경인지 확인하십시오. (이 경우 로컬 환경으로 테스트 시에만 소켓 서버를 열도록 처리해야 합니다.)

2. **재시도 루프로 인한 콘솔 폭증**
   - 소켓 생성 인자에 `reconnectionAttempts: 3`을 넣어 연결이 거부되는 인프라에서는 최대 3회 시도 후 연결을 조용히 중단시켜야 성능 및 부하 문제를 원천 해결할 수 있습니다.
