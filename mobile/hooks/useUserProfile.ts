import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient, userApi, UpdateProfileData } from '../utils/api';
import { Alert } from 'react-native';

import { useAuth } from '@clerk/expo';

export const useCurrentUser = () => {
  const api = useApiClient();
  const { isSignedIn } = useAuth();
  return useQuery({
    queryKey: ['currentUser'],
    queryFn: async () => {
      const response = await userApi.getCurrentUser(api);
      return response.data.user || null;
    },
    enabled: !!isSignedIn,
  });
};

export const useUserProfile = (username: string) => {
  const api = useApiClient();
  return useQuery({
    queryKey: ['userProfile', username],
    queryFn: async () => {
      if (!username) return null;
      const response = await userApi.getUserProfile(api, username);
      return response.data.user || null;
    },
    enabled: !!username,
  });
};

export const useUpdateProfile = () => {
  const api = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: UpdateProfileData) => {
      const response = await userApi.updateProfile(api, data);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
      if (data?.user?.username) {
        queryClient.invalidateQueries({ queryKey: ['userProfile', data.user.username] });
      }
      Alert.alert('성공', '프로필이 업데이트되었습니다.');
    },
    onError: (error) => {
      console.error('Failed to update profile:', error);
      Alert.alert('오류', '프로필 업데이트에 실패했습니다.');
    },
  });
};

export const useFollowUser = () => {
  const api = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (targetUserId: string) => {
      const response = await userApi.followUser(api, targetUserId);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
      queryClient.invalidateQueries({ queryKey: ['userProfile'] });
      queryClient.invalidateQueries({ queryKey: ['searchUsers'] }); // 검색 결과 무효화하여 즉시 팔로우 UI 업데이트
    },
    onError: (error) => {
      console.error('Failed to follow/unfollow user:', error);
    },
  });
};

export const useSearchUsers = (query: string) => {
  const api = useApiClient();
  return useQuery({
    queryKey: ['searchUsers', query],
    queryFn: async () => {
      if (!query) return [];
      const response = await userApi.searchUsers(api, query);
      return response.data.users || [];
    },
    enabled: !!query,
  });
};
