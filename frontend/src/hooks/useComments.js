import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient, commentApi } from '../utils/api';

export const useComments = (postId) => {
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

export const useUserComments = (username) => {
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
    mutationFn: async ({ postId, content }) => {
      const response = await commentApi.createComment(api, postId, content);
      return response.data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['comments', variables.postId] });
      queryClient.invalidateQueries({ queryKey: ['comments', 'user'] });
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
    onError: (error) => {
      console.error('Failed to create comment:', error);
      alert('댓글 등록에 실패했습니다.');
    },
  });
};

export const useDeleteComment = () => {
  const api = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ commentId }) => {
      const response = await commentApi.deleteComment(api, commentId);
      return response.data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['comments', variables.postId] });
      queryClient.invalidateQueries({ queryKey: ['comments', 'user'] });
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      alert('댓글이 삭제되었습니다.');
    },
    onError: (error) => {
      console.error('Failed to delete comment:', error);
      const errorMsg = error.response?.data?.message || error.message || '댓글 삭제에 실패했습니다.';
      alert(`댓글 삭제에 실패했습니다.\n(${errorMsg})`);
    },
  });
};
