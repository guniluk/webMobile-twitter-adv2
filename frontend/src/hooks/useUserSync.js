import { useUser, useAuth } from '@clerk/clerk-react';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { useApiClient, userApi } from '../utils/api';

export const useUserSync = () => {
  const { isLoaded, isSignedIn } = useUser();
  const { getToken } = useAuth();
  const api = useApiClient();
  const hasAttemptedSync = useRef(false);

  const { mutate } = useMutation({
    mutationFn: async () => {
      const response = await userApi.syncUser(api);
      return response.data;
    },
    onSuccess: (data) => {
      console.log('User synced successfully with MongoDB:', data.message);
    },
    onError: (error) => {
      hasAttemptedSync.current = false;
      console.error('Failed to sync user with MongoDB:', error);
    },
  });

  useEffect(() => {
    if (!isSignedIn) {
      hasAttemptedSync.current = false;
      return;
    }

    const checkAndSync = async () => {
      if (isLoaded && isSignedIn && !hasAttemptedSync.current) {
        try {
          const token = await getToken();
          if (!token) {
            console.log('Clerk token is not ready yet, postponing user sync...');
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
