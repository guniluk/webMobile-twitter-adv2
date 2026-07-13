import { useUser, useAuth } from '@clerk/expo';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { isAxiosError } from 'axios';
import { useApiClient, userApi } from '../utils/api';

export interface SyncResponse {
  user: {
    clerkId: string;
    email: string;
    firstName: string;
    lastName: string;
    username: string;
    profilePicture: string;
    bannerImage: string;
    bio: string;
    location: string;
    followers: string[];
    following: string[];
    createdAt: string;
    updatedAt: string;
  };
  message: string;
}

export const useUserSync = () => {
  const { isLoaded, isSignedIn } = useUser();
  const { getToken } = useAuth();
  const api = useApiClient();
  const hasAttemptedSync = useRef(false);

  const { mutate } = useMutation<SyncResponse, Error>({
    mutationFn: async () => {
      const response = await userApi.syncUser(api);
      return response.data;
    },
    onSuccess: (data) => {
      console.log('User synced successfully with MongoDB:', data.message);
    },
    onError: (error) => {
      // 실패 시 다음 세션/렌더 주기에서 다시 동기화 시도할 수 있도록 상태 복구
      hasAttemptedSync.current = false;

      if (isAxiosError(error) && error.response?.data) {
        console.error(
          'Failed to sync user with MongoDB (Server Error):',
          JSON.stringify(error.response.data, null, 2),
        );
      } else {
        console.error('Failed to sync user with MongoDB:', error);
      }
    },
  });

  useEffect(() => {
    // Reset sync attempts if user signs out
    if (!isSignedIn) {
      hasAttemptedSync.current = false;
      return;
    }

    const checkAndSync = async () => {
      // Only run the sync logic if the Clerk user has finished loading, is signed in,
      // and we haven't already attempted to sync in the current session.
      if (isLoaded && isSignedIn && !hasAttemptedSync.current) {
        try {
          // Verify if Clerk session token is fully loaded and available
          const token = await getToken();
          if (!token) {
            console.log(
              'Clerk token is not ready yet, postponing user sync...',
            );
            return;
          }

          hasAttemptedSync.current = true;
          mutate();
        } catch (err) {
          console.error('Error getting Clerk token for sync:', err);
        }
      }
    };

    void checkAndSync();
  }, [isLoaded, isSignedIn, getToken, mutate]);
};
