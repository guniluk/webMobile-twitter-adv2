import { useClerk } from '@clerk/expo';
import { useState, useCallback, useRef, useEffect } from 'react';
import { Alert } from 'react-native';

export interface UseSignOutResult {
  handleSignOut: () => void;
  isPending: boolean;
  error: Error | null;
}

export const useSignOut = (): UseSignOutResult => {
  const { signOut } = useClerk();
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const isMounted = useRef(true);

  // Track component mount status to avoid memory leak / state update on unmounted component
  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const performSignOut = useCallback(async () => {
    setIsPending(true);
    setError(null);
    try {
      await signOut();
    } catch (err) {
      if (isMounted.current) {
        setError(err instanceof Error ? err : new Error('Sign out failed'));
        Alert.alert('Error', 'Failed to sign out. Please try again.');
      }
    } finally {
      if (isMounted.current) {
        setIsPending(false);
      }
    }
  }, [signOut]);

  const handleSignOut = useCallback(() => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: () => {
            void performSignOut();
          },
        },
      ],
      { cancelable: true },
    );
  }, [performSignOut]);

  return { handleSignOut, isPending, error };
};
