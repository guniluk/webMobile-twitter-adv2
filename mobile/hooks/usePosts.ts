import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient, postApi } from '../utils/api';
import { Alert } from 'react-native';

export const usePosts = () => {
  const api = useApiClient();
  return useQuery({
    queryKey: ['posts'],
    queryFn: async () => {
      const response = await postApi.getPosts(api);
      return response.data.posts || [];
    },
  });
};

export const useUserPosts = (username: string) => {
  const api = useApiClient();
  return useQuery({
    queryKey: ['posts', 'user', username],
    queryFn: async () => {
      if (!username) return [];
      const response = await postApi.getUserPosts(api, username);
      return response.data.posts || [];
    },
    enabled: !!username,
  });
};

export const useUserLikedPosts = (username: string) => {
  const api = useApiClient();
  return useQuery({
    queryKey: ['posts', 'liked', username],
    queryFn: async () => {
      if (!username) return [];
      const response = await postApi.getUserLikedPosts(api, username);
      return response.data.posts || [];
    },
    enabled: !!username,
  });
};

export const useLikePost = () => {
  const api = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (postId: string) => {
      const response = await postApi.likePost(api, postId);
      return response.data;
    },
    onSuccess: (data, postId) => {
      // 캐시 갱신
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      queryClient.invalidateQueries({ queryKey: ['posts', 'user'] });
      queryClient.invalidateQueries({ queryKey: ['posts', 'liked'] });
    },
    onError: (error) => {
      console.error('Failed to like post:', error);
    },
  });
};

export const useDeletePost = () => {
  const api = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (postId: string) => {
      const response = await postApi.deletePost(api, postId);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      queryClient.invalidateQueries({ queryKey: ['posts', 'user'] });
      queryClient.invalidateQueries({ queryKey: ['posts', 'liked'] });
      Alert.alert('성공', '게시글이 삭제되었습니다.');
    },
    onError: (error: any) => {
      console.error('Failed to delete post:', error);
      const errorMsg = error.response?.data?.message || error.message || '게시글 삭제에 실패했습니다.';
      Alert.alert('오류', `게시글 삭제에 실패했습니다.\n(${errorMsg})`);
    },
  });
};
