import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient, userApi } from '../utils/api';
import { useAuth } from '@clerk/clerk-react';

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

export const useUserProfile = (username) => {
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
    mutationFn: async (data) => {
      const response = await userApi.updateProfile(api, data);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
      if (data?.user?.username) {
        queryClient.invalidateQueries({ queryKey: ['userProfile', data.user.username] });
      }
      alert('프로필이 업데이트되었습니다.');
    },
    onError: (error) => {
      console.error('Failed to update profile:', error);
      alert('프로필 업데이트에 실패했습니다.');
    },
  });
};

export const useFollowUser = () => {
  const api = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (targetUserId) => {
      const response = await userApi.followUser(api, targetUserId);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currentUser'] });
      queryClient.invalidateQueries({ queryKey: ['userProfile'] });
      queryClient.invalidateQueries({ queryKey: ['searchUsers'] });
    },
    onError: (error) => {
      console.error('Failed to follow/unfollow user:', error);
    },
  });
};

export const useSearchUsers = (query) => {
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
