import React from 'react';
import { View, Image } from 'react-native';
import { useChat } from '../context/ChatContext';

interface UserAvatarProps {
  uri: string;
  userId?: string;
  size?: number;
  showStatus?: boolean;
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  uri,
  userId,
  size = 40,
  showStatus = true,
}) => {
  // 개별 리스너 대신 ChatContext의 중앙 리스트를 구독하여 비일관성 제거 및 부하 절감
  const { onlineUsers } = useChat();
  const isOnline = userId ? onlineUsers.includes(userId) : false;
  
  // 아바타 크기에 비례하여 뱃지 및 테두리 크기 조절
  const badgeSize = Math.max(6, Math.round(size * 0.28));

  return (
    <View style={{ width: size, height: size, position: 'relative' }}>
      <Image
        source={{ uri }}
        style={{ width: size, height: size, borderRadius: size / 2 }}
      />
      {showStatus && userId && (
        <View
          style={{
            position: 'absolute',
            bottom: -1,
            right: -1,
            width: badgeSize,
            height: badgeSize,
            borderRadius: badgeSize / 2,
            backgroundColor: isOnline ? '#22c55e' : '#94a3b8', // 온라인: 녹색, 오프라인: 회색
            borderWidth: 1.5,
            borderColor: '#ffffff',
          }}
          className="border-white dark:border-slate-900"
        />
      )}
    </View>
  );
};
