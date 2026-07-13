import React from 'react';
import { View, Text, Alert, Pressable } from 'react-native';
import { useColorScheme } from 'nativewind';
import { Ionicons } from '@expo/vector-icons';
import { formatTimeAgo } from './formatTimeAgo';
import { UserAvatar } from './UserAvatar';

interface CommentListItemProps {
  comment: any;
  onDelete: (commentId: string, postId: string) => void;
}

export const CommentListItem: React.FC<CommentListItemProps> = ({ comment, onDelete }) => {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';
  const post = comment.post;

  const handlePressDelete = () => {
    Alert.alert(
      '답글 삭제',
      '정말 이 답글을 삭제하시겠습니까?',
      [
        { text: '취소', style: 'cancel' },
        {
          text: '삭제',
          style: 'destructive',
          onPress: () => onDelete(comment._id, post?._id || ''),
        },
      ],
      { cancelable: true }
    );
  };

  const postTime = post ? formatTimeAgo(post.createdAt) : '';
  const postName = post?.user ? `${post.user.firstName || ''} ${post.user.lastName || ''}`.trim() : '';

  return (
    <View className="p-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      {/* 원문 게시글 영역 (인용구 스타일) */}
      {post ? (
        <View className="bg-slate-50 dark:bg-slate-800/30 p-3 rounded-xl border border-slate-200 dark:border-slate-800/80 mb-3">
          <View className="flex-row items-center mb-1">
            <View className="mr-2">
              <UserAvatar
                uri={post.user?.profilePicture || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                userId={post.user?._id}
                size={20}
              />
            </View>
            <Text className="font-semibold text-slate-900 dark:text-white text-xs mr-1">
              {postName}
            </Text>
            <Text className="text-slate-500 dark:text-slate-400 text-[10px]">
              @{post.user?.username} · {postTime}
            </Text>
          </View>
          <Text className="text-slate-700 dark:text-slate-300 text-xs leading-relaxed" numberOfLines={2}>
            {post.content}
          </Text>
        </View>
      ) : (
        <View className="bg-slate-100 dark:bg-slate-800/50 p-2.5 rounded-lg mb-3">
          <Text className="text-slate-400 dark:text-slate-400 text-xs italic">
            삭제된 게시글에 작성한 답글입니다.
          </Text>
        </View>
      )}

      {/* 내 댓글 내용 및 삭제 버튼 */}
      <View className="flex-row items-start pl-1">
        <Ionicons
          name="arrow-redo-outline"
          size={14}
          color={isDark ? '#64748b' : '#94a3b8'}
          style={{ marginRight: 6, transform: [{ scaleY: -1 }] }}
        />
        <View className="flex-1">
          <Text className="text-xs text-slate-550 dark:text-slate-400 font-semibold mb-1">
            내가 남긴 답글
          </Text>
          <Text className="text-sm text-slate-900 dark:text-slate-100 leading-relaxed font-normal">
            {comment.content}
          </Text>
        </View>
        
        <Pressable onPress={handlePressDelete} className="p-1.5 active:scale-95 ml-2">
          <Ionicons name="trash-outline" size={15} color="#ef4444" />
        </Pressable>
      </View>
    </View>
  );
};
