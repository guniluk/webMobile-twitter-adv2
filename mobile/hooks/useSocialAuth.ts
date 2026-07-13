import React from 'react';
import { useSSO } from '@clerk/expo';

export function useSocialAuth() {
  const { startSSOFlow } = useSSO();
  const [isPending, setIsPending] = React.useState(false);

  const handleSignUp = React.useCallback(
    async (strategy: 'oauth_google' | 'oauth_apple') => {
      setIsPending(true);
      try {
        const { createdSessionId, setActive } = await startSSOFlow({
          strategy,
        });
        if (createdSessionId && setActive) {
          await setActive({ session: createdSessionId });
        }
      } catch (err) {
        console.error(`Error: ${strategy}`, err);
      } finally {
        setIsPending(false);
      }
    },
    [startSSOFlow],
  );

  return {
    handleSignUp,
    isPending,
  };
}
