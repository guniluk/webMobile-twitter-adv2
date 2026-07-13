import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient, commentApi } from '../utils/api';
import { Alert } from 'react-native';

export const useComments = (postId: string) => {
  const api = useApiClient();
  return useQuery({
    queryKey: ['comments', postId],
    queryFn: async () => {
      if (!postId) return [];
      const response = await commentApi.getComments(api, postId);
      return response.data.comments || [];
    },
    enabled: !!postId,
  });
};

export const useUserComments = (username: string) => {
  const api = useApiClient();
  return useQuery({
    queryKey: ['comments', 'user', username],
    queryFn: async () => {
      if (!username) return [];
      const response = await commentApi.getUserComments(api, username);
      return response.data.comments || [];
    },
    enabled: !!username,
  });
};

export const useCreateComment = () => {
  const api = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ postId, content }: { postId: string; content: string }) => {
      const response = await commentApi.createComment(api, postId, content);
      return response.data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['comments', variables.postId] });
      queryClient.invalidateQueries({ queryKey: ['comments', 'user'] });
      queryClient.invalidateQueries({ queryKey: ['posts'] }); // 포스트의 댓글 개수 반영을 위해 피드 갱신
    },
    onError: (error) => {
      console.error('Failed to create comment:', error);
      Alert.alert('오류', '댓글 등록에 실패했습니다.');
    },
  });
};

export const useDeleteComment = () => {
  const api = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ commentId, postId }: { commentId: string; postId: string }) => {
      const response = await commentApi.deleteComment(api, commentId);
      return response.data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['comments', variables.postId] });
      queryClient.invalidateQueries({ queryKey: ['comments', 'user'] });
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      Alert.alert('성공', '댓글이 삭제되었습니다.');
    },
    onError: (error: any) => {
      console.error('Failed to delete comment:', error);
      const errorMsg = error.response?.data?.message || error.message || '댓글 삭제에 실패했습니다.';
      Alert.alert('오류', `댓글 삭제에 실패했습니다.\n(${errorMsg})`);
    },
  });
};
