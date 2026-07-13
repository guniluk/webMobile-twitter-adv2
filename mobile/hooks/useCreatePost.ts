import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient, postApi } from '../utils/api';
import { Alert } from 'react-native';

export interface CreatePostVariables {
  content: string;
  imageUri?: string;
}

export const useCreatePost = () => {
  const api = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ content, imageUri }: CreatePostVariables) => {
      const formData = new FormData();
      formData.append('content', content);

      if (imageUri) {
        const filename = imageUri.split('/').pop() || 'photo.jpg';
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : `image/jpeg`;

        formData.append('image', {
          uri: imageUri,
          name: filename,
          type,
        } as any);
      }

      const response = await postApi.createPost(api, formData);
      return response.data;
    },
    onSuccess: () => {
      // 포스트 작성 후 피드 목록 무효화하여 최신 데이터 리로드
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
    onError: (error: any) => {
      console.error('Failed to create post:', error);
      Alert.alert('오류', '게시글을 작성하는 데 실패했습니다.');
    },
  });
};
