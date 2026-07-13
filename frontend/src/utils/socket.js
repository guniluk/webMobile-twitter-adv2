import { io } from 'socket.io-client';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api';

const IS_VERCEL = API_BASE_URL ? API_BASE_URL.includes('vercel.app') : false;

const SOCKET_URL =
  API_BASE_URL && !IS_VERCEL ? API_BASE_URL.replace(/\/api\/?$/, '') : '';

let socket = null;
let onlineUsers = [];
const listeners = new Set();

export const getOnlineUsers = () => onlineUsers;

export const subscribeOnlineUsers = (callback) => {
  listeners.add(callback);
  callback(onlineUsers);
  return () => {
    listeners.delete(callback);
  };
};

export const getSocket = () => {
  if (IS_VERCEL) {
    return null;
  }

  if (!socket && SOCKET_URL) {
    console.log('[Socket] Initializing socket client with URL:', SOCKET_URL);
    socket = io(SOCKET_URL, {
      transports: ['polling', 'websocket'],
      autoConnect: false,
      forceNew: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 5000,
      timeout: 8000,
    });

    socket.on('connect', () => {
      console.log('[Socket] Connected to server successfully. ID:', socket?.id);
    });

    socket.on('connect_error', (err) => {
      console.log('[Socket] Connection error:', err.message);
    });

    socket.on('get_online_users', (users) => {
      onlineUsers = users;
      listeners.forEach((listener) => listener(users));
    });
  }
  return socket;
};

export const connectSocket = (userId) => {
  const s = getSocket();
  if (s) {
    if (!s.connected) {
      s.connect();
    }
    s.emit('register_user', userId);
    console.log('[Socket] Registered user:', userId);
  }
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
    console.log('[Socket] Disconnected');
  }
};
