import React, { useState } from 'react';
import {
  View,
  Image,
  TextInput,
  Pressable,
  Text,
  ActivityIndicator,
} from 'react-native';
import { useUser } from '@clerk/expo';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useCreatePost } from '../hooks/useCreatePost';

export const PostComposer = () => {
  const { user } = useUser();
  const [content, setContent] = useState('');
  const [imageUri, setImageUri] = useState<string | undefined>(undefined);

  const createPostMutation = useCreatePost();

  const userAvatar =
    user?.imageUrl ||
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100';

  const pickImage = async () => {
    // 권한 요청
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      alert('이미지를 선택하기 위해 사진 보관함 접근 권한이 필요합니다.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setImageUri(result.assets[0].uri);
    }
  };

  const handlePost = () => {
    if (!content.trim() && !imageUri) return;

    createPostMutation.mutate(
      { content, imageUri },
      {
        onSuccess: () => {
          setContent('');
          setImageUri(undefined);
        },
      },
    );
  };

  const isPostEmpty = !content.trim() && !imageUri;
  const isLoading = createPostMutation.isPending;

  return (
    <View className="m-4 p-4 rounded-2xl border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40">
      <View className="flex-row">
        {/* Avatar */}
        <Image
          source={{ uri: userAvatar }}
          className="w-10 h-10 rounded-full mr-3"
        />

        {/* Input & Actions */}
        <View className="flex-1">
          <TextInput
            placeholder="무슨 일이 일어나고 있나요?"
            placeholderTextColor="#94a3b8"
            multiline
            value={content}
            onChangeText={setContent}
            className="text-slate-950 dark:text-white text-base leading-relaxed py-1 min-h-[40px] text-left"
            style={{ textAlignVertical: 'top' }}
          />

          {/* Selected Image Preview */}
          {imageUri && (
            <View className="relative mt-3 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
              <Image
                source={{ uri: imageUri }}
                className="w-full h-48"
                resizeMode="cover"
              />
              <Pressable
                onPress={() => setImageUri(undefined)}
                className="absolute top-2 right-2 bg-slate-900/80 p-1.5 rounded-full"
              >
                <Ionicons name="close" size={16} color="white" />
              </Pressable>
            </View>
          )}

          {/* Action Row */}
          <View className="flex-row justify-between items-center mt-3 pt-2 border-t border-slate-100 dark:border-slate-800/50">
            {/* Image Pick Button */}
            <Pressable
              onPress={pickImage}
              disabled={isLoading}
              className="p-2 rounded-full active:bg-slate-100 dark:active:bg-slate-800"
            >
              <Ionicons name="image-outline" size={20} color="#0284c7" />
            </Pressable>

            {/* Post Submit Button */}
            <Pressable
              onPress={handlePost}
              disabled={isPostEmpty || isLoading}
              className={`px-4 py-1.5 rounded-full justify-center flex-row items-center ${
                isPostEmpty || isLoading
                  ? 'bg-sky-500/50'
                  : 'bg-sky-500 active:bg-sky-600'
              }`}
            >
              {isLoading ? (
                <ActivityIndicator
                  size="small"
                  color="white"
                  className="mr-1"
                />
              ) : (
                <Text className="text-white font-bold text-sm">게시하기</Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
};
