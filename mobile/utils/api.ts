import { create, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { useAuth } from '@clerk/expo';
import { useMemo, useRef, useEffect } from 'react';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;

export type GetToken = (options?: {
  template?: string;
}) => Promise<string | null>;

export interface UpdateProfileData {
  firstName?: string;
  lastName?: string;
  bio?: string;
  location?: string;
  profilePicture?: string;
  bannerImage?: string;
}

// make axios instance with clerk token
export const createApiClient = (getToken: GetToken): AxiosInstance => {
  const api = create({
    baseURL: API_BASE_URL,
    timeout: 15000, // 모바일 네트워크 불안정성을 고려한 15초 타임아웃 추가
    headers: {
      'Content-Type': 'application/json',
    },
  });

  api.interceptors.request.use(
    async (config: InternalAxiosRequestConfig) => {
      try {
        const token = await getToken();
        if (token) {
          config.headers.set('Authorization', `Bearer ${token}`);
        }
      } catch (error) {
        console.error('API Request Interceptor Error:', error);
      }
      return config;
    },
    (error: unknown) => Promise.reject(error),
  );

  return api;
};

// Get an Axios instance with Clerk authentication token applied within a React component.
// useRef와 useMemo를 활용해 getToken 함수 참조 변경 시에도 Axios 인스턴스의 잦은 재생성을 방지하여 성능 극대화
export const useApiClient = (): AxiosInstance => {
  const { getToken } = useAuth();
  const getTokenRef = useRef(getToken);

  useEffect(() => {
    getTokenRef.current = getToken;
  }, [getToken]);

  return useMemo(() => createApiClient(() => getTokenRef.current()), []);
};

export const userApi = {
  syncUser: (api: AxiosInstance) => api.post('/users/sync'),
  getCurrentUser: (api: AxiosInstance) => api.get('/users/me'),
  getUserProfile: (api: AxiosInstance, username: string) =>
    api.get(`/users/profile/${username}`),
  updateProfile: (api: AxiosInstance, data: UpdateProfileData) =>
    api.put('/users/profile', data),
  followUser: (api: AxiosInstance, targetUserId: string) =>
    api.post(`/users/follow/${targetUserId}`),
  searchUsers: (api: AxiosInstance, query: string) =>
    api.get(`/users/search?q=${query}`),
};

export const postApi = {
  createPost: (api: AxiosInstance, formData: FormData) =>
    api.post('/posts', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }),
  getPosts: (api: AxiosInstance) => api.get('/posts'),
  getUserPosts: (api: AxiosInstance, username: string) =>
    api.get(`/posts/user/${username}`),
  getUserLikedPosts: (api: AxiosInstance, username: string) =>
    api.get(`/posts/user/${username}/liked`),
  likePost: (api: AxiosInstance, postId: string) =>
    api.post(`/posts/${postId}/like`),
  deletePost: (api: AxiosInstance, postId: string) =>
    api.delete(`/posts/${postId}`),
};

export const commentApi = {
  getComments: (api: AxiosInstance, postId: string) =>
    api.get(`/comments/post/${postId}`),
  getUserComments: (api: AxiosInstance, username: string) =>
    api.get(`/comments/user/${username}`),
  createComment: (api: AxiosInstance, postId: string, content: string) =>
    api.post(`/comments/post/${postId}`, { content }),
  deleteComment: (api: AxiosInstance, commentId: string) =>
    api.delete(`/comments/${commentId}`),
};

export const notificationApi = {
  getNotifications: (api: AxiosInstance) => api.get('/notifications'),
  deleteNotification: (api: AxiosInstance, notificationId: string) =>
    api.delete(`/notifications/${notificationId}`),
};

export const messageApi = {
  getChatRooms: (api: AxiosInstance, q?: string) =>
    api.get('/messages/rooms', { params: q ? { q } : {} }),
  getMessages: (api: AxiosInstance, roomId: string) =>
    api.get(`/messages/rooms/${roomId}/messages`),
  sendMessage: (api: AxiosInstance, recipientId: string, text: string) =>
    api.post('/messages/send', { recipientId, text }),
  deleteChatRoom: (api: AxiosInstance, roomId: string) =>
    api.delete(`/messages/rooms/${roomId}`),
};
