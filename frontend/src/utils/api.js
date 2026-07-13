import axios from 'axios';
import { useAuth } from '@clerk/clerk-react';
import { useMemo } from 'react';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

// Create axios instance with clerk token
export const createApiClient = (getToken) => {
  const api = axios.create({
    baseURL: API_BASE_URL,
    timeout: 15000,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  api.interceptors.request.use(
    async (config) => {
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
    (error) => Promise.reject(error),
  );

  return api;
};

export const useApiClient = () => {
  const { getToken } = useAuth();
  return useMemo(() => createApiClient(getToken), [getToken]);
};

export const userApi = {
  syncUser: (api) => api.post('/users/sync'),
  getCurrentUser: (api) => api.get('/users/me'),
  getUserProfile: (api, username) => api.get(`/users/profile/${username}`),
  updateProfile: (api, data) => api.put('/users/profile', data),
  followUser: (api, targetUserId) => api.post(`/users/follow/${targetUserId}`),
  searchUsers: (api, query) => api.get(`/users/search?q=${query}`),
  getUsersByIds: (api, ids) => api.post('/users/batch', { ids }),
};

export const postApi = {
  createPost: (api, formData) =>
    api.post('/posts', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }),
  getPosts: (api) => api.get('/posts'),
  getUserPosts: (api, username) => api.get(`/posts/user/${username}`),
  getUserLikedPosts: (api, username) =>
    api.get(`/posts/user/${username}/liked`),
  likePost: (api, postId) => api.post(`/posts/${postId}/like`),
  deletePost: (api, postId) => api.delete(`/posts/${postId}`),
};

export const commentApi = {
  getComments: (api, postId) => api.get(`/comments/post/${postId}`),
  getUserComments: (api, username) => api.get(`/comments/user/${username}`),
  createComment: (api, postId, content) =>
    api.post(`/comments/post/${postId}`, { content }),
  deleteComment: (api, commentId) => api.delete(`/comments/${commentId}`),
};

export const notificationApi = {
  getNotifications: (api) => api.get('/notifications'),
  deleteNotification: (api, notificationId) =>
    api.delete(`/notifications/${notificationId}`),
};

export const messageApi = {
  getChatRooms: (api, q) =>
    api.get('/messages/rooms', { params: q ? { q } : {} }),
  getMessages: (api, roomId) => api.get(`/messages/rooms/${roomId}/messages`),
  sendMessage: (api, recipientId, text) =>
    api.post('/messages/send', { recipientId, text }),
  deleteChatRoom: (api, roomId) => api.delete(`/messages/rooms/${roomId}`),
};
