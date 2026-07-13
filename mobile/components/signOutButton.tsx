import React from 'react';
import { Pressable, ActivityIndicator } from 'react-native';
import { useSignOut } from '../hooks/useSignOut';
import { useColorScheme } from 'nativewind';
import { Ionicons } from '@expo/vector-icons';

interface SignOutButtonProps {
  className?: string;
}

export const SignOutButton = ({ className }: SignOutButtonProps) => {
  const { handleSignOut, isPending } = useSignOut();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  return (
    <Pressable
      onPress={handleSignOut}
      disabled={isPending}
      className={`p-2 rounded-full active:bg-slate-100 dark:active:bg-slate-800 justify-center items-center ${isPending ? 'opacity-65' : ''} ${className || ''}`}
    >
      {isPending ? (
        <ActivityIndicator
          size="small"
          color={isDark ? '#eab308' : '#ef4444'}
        />
      ) : (
        <Ionicons
          name="log-out-outline"
          size={20}
          color={isDark ? '#eab308' : '#ef4444'}
        />
      )}
    </Pressable>
  );
};
