import React from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface EditProfileModalProps {
  visible: boolean;
  onClose: () => void;
  firstName: string;
  setFirstName: (val: string) => void;
  lastName: string;
  setLastName: (val: string) => void;
  bio: string;
  setBio: (val: string) => void;
  location: string;
  setLocation: (val: string) => void;
  onSave: () => void;
  isPending: boolean;
  isDark: boolean;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  visible,
  onClose,
  firstName,
  setFirstName,
  lastName,
  setLastName,
  bio,
  setBio,
  location,
  setLocation,
  onSave,
  isPending,
  isDark,
}) => {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 bg-black/60 justify-end"
      >
        <View className="bg-white dark:bg-slate-900 rounded-t-3xl h-[65%] p-4">
          {/* Modal Header */}
          <View className="flex-row justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-800">
            <Text className="text-base font-bold text-slate-900 dark:text-white">
              프로필 수정
            </Text>
            <Pressable
              onPress={onClose}
              className="p-1.5 rounded-full bg-slate-100 dark:bg-slate-800"
            >
              <Ionicons
                name="close"
                size={20}
                color={isDark ? '#e2e8f0' : '#475569'}
              />
            </Pressable>
          </View>

          <ScrollView className="mt-4 flex-1" showsVerticalScrollIndicator={false}>
            {/* First Name Input */}
            <Text className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              이름 (First Name)
            </Text>
            <TextInput
              value={firstName}
              onChangeText={setFirstName}
              className="bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2 rounded-lg text-sm mb-4 border border-slate-200 dark:border-slate-700"
            />

            {/* Last Name Input */}
            <Text className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              성 (Last Name)
            </Text>
            <TextInput
              value={lastName}
              onChangeText={setLastName}
              className="bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2 rounded-lg text-sm mb-4 border border-slate-200 dark:border-slate-700"
            />

            {/* Bio Input */}
            <Text className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              자기소개 (Bio)
            </Text>
            <TextInput
              value={bio}
              onChangeText={setBio}
              multiline
              numberOfLines={3}
              className="bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2 rounded-lg text-sm mb-4 border border-slate-200 dark:border-slate-700 text-left min-h-[60px]"
              style={{ textAlignVertical: 'top' }}
            />

            {/* Location Input */}
            <Text className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              위치 (Location)
            </Text>
            <TextInput
              value={location}
              onChangeText={setLocation}
              className="bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-2 rounded-lg text-sm mb-4 border border-slate-200 dark:border-slate-700"
            />
          </ScrollView>

          {/* Save Button */}
          <Pressable
            onPress={onSave}
            disabled={isPending}
            className="bg-sky-500 py-3 rounded-full justify-center items-center mt-2 mb-4 active:bg-sky-600"
          >
            {isPending ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <Text className="text-white font-bold text-sm">저장</Text>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};
