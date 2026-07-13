import { io, Socket } from "socket.io-client";

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;

// Vercel 도메인 판별 플래그
const IS_VERCEL = API_BASE_URL ? API_BASE_URL.includes("vercel.app") : false;

// API_BASE_URL에서 '/api' 경로를 제외한 순수 도메인 및 포트로 소켓 서버 주소 빌드
const SOCKET_URL =
  API_BASE_URL && !IS_VERCEL ? API_BASE_URL.replace(/\/api\/?$/, "") : "";

let socket: Socket | null = null;
let onlineUsers: string[] = [];
const listeners = new Set<(users: string[]) => void>();

export const getOnlineUsers = () => onlineUsers;

export const subscribeOnlineUsers = (callback: (users: string[]) => void) => {
  listeners.add(callback);
  callback(onlineUsers);
  return () => {
    listeners.delete(callback);
  };
};

export const getSocket = (): Socket | null => {
  if (IS_VERCEL) {
    // Vercel 환경일 때는 아예 소켓 클라이언트를 생성/반환하지 않음 (서버리스 리소스 낭비 원천 차단)
    return null;
  }

  if (!socket && SOCKET_URL) {
    console.log("[Socket] Initializing socket client with URL:", SOCKET_URL);
    socket = io(SOCKET_URL, {
      transports: ["polling", "websocket"],
      autoConnect: false,
      forceNew: true,
      reconnection: true,
      reconnectionAttempts: 3, // 연결 실패 시 무한 재시도를 막고 최대 3회만 시도 (경고 누적 방지)
      reconnectionDelay: 10000, // 재시도 간격을 10초로 대폭 늘려 부하 절감
      timeout: 8000, // 연결 타임아웃 8초 설정
    });

    socket.on("connect", () => {
      console.log("[Socket] Connected to server successfully. ID:", socket?.id);
    });

    socket.on("connect_error", (err) => {
      console.log(
        "[Socket] Connection failed (expected in serverless):",
        err.message,
      );
    });

    // 실시간 온라인 유저 업데이트 수신
    socket.on("get_online_users", (users: string[]) => {
      onlineUsers = users;
      listeners.forEach((listener) => listener(users));
    });
  }
  return socket;
};

export const connectSocket = (userId: string) => {
  const s = getSocket();
  if (s) {
    if (!s.connected) {
      s.connect();
    }
    s.emit("register_user", userId);
    console.log("[Socket] Registered user:", userId);
  }
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
    console.log("[Socket] Disconnected");
  }
};
