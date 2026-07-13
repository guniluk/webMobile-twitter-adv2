import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient, messageApi } from '../utils/api';
import { Alert } from 'react-native';

export const useChatRooms = (searchQuery?: string, refetchInterval?: number) => {
  const api = useApiClient();
  return useQuery({
    queryKey: ['chatRooms', searchQuery],
    queryFn: async () => {
      const response = await messageApi.getChatRooms(api, searchQuery);
      return response.data.chatRooms || [];
    },
    refetchInterval: refetchInterval,
  });
};

export const useChatMessages = (roomId: string | null) => {
  const api = useApiClient();
  return useQuery({
    queryKey: ['chatMessages', roomId],
    queryFn: async () => {
      if (!roomId) return [];
      const response = await messageApi.getMessages(api, roomId);
      return response.data.messages || [];
    },
    enabled: !!roomId,
  });
};

export const useSendMessage = () => {
  const api = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ recipientId, text }: { recipientId: string; text: string }) => {
      const response = await messageApi.sendMessage(api, recipientId, text);
      return response.data;
    },
    onSuccess: (data) => {
      // 대화방 목록 및 해당 대화방 메시지 갱신
      queryClient.invalidateQueries({ queryKey: ['chatRooms'] });
      queryClient.invalidateQueries({ queryKey: ['chatMessages', data.roomId] });
    },
    onError: (error) => {
      console.error('Failed to send message:', error);
      Alert.alert('오류', '메시지 전송에 실패했습니다.');
    },
  });
};

export const useDeleteChatRoom = () => {
  const api = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (roomId: string) => {
      const response = await messageApi.deleteChatRoom(api, roomId);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chatRooms'] });
    },
    onError: (error) => {
      console.error('Failed to delete chat room:', error);
      Alert.alert('오류', '대화방 삭제에 실패했습니다.');
    },
  });
};
