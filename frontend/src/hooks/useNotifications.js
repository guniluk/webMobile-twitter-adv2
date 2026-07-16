import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient, notificationApi } from '../utils/api';

export const useNotifications = () => {
  const api = useApiClient();
  return useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const response = await notificationApi.getNotifications(api);
      return response.data.notifications || [];
    },
    staleTime: 5000, // 5초 동안 캐시 유지
  });
};

export const useDeleteNotification = () => {
  const api = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (notificationId) => {
      const response = await notificationApi.deleteNotification(api, notificationId);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
    onError: (error) => {
      console.error('Failed to delete notification:', error);
      alert('알림 삭제에 실패했습니다.');
    },
  });
};
