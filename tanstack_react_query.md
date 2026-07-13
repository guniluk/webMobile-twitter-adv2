# Expo & React Native에서 @tanstack/react-query (v5) 사용 가이드

모바일 애플리케이션 개발 시 **서버 상태(Server State)**의 비동기 통신, 캐싱, 동기화, 업데이트를 매우 강력하고 간편하게 처리해 주는 `@tanstack/react-query` v5의 설정 절차 및 사용법입니다.

이 가이드는 **Expo Router** 프로젝트 구조와 `Axios` 기반의 클라이언트를 사용하는 환경을 기준으로 쉽고 상세하게 설명합니다.

---

## 1. 패키지 설치 (Installation)

React Query 본체와 모바일 네트워크 상태 감지를 위한 `@react-native-community/netinfo` 패키지를 설치합니다.

```bash
# Expo 프로젝트 내에서 설치
npx expo install @tanstack/react-query @react-native-community/netinfo
```

> [!NOTE]
> `npx expo install`을 사용하면 현재 Expo SDK 버전과 가장 호환성이 높은 안정된 버전을 자동으로 찾아 설치해 줍니다.

---

## 2. 모바일 라이프사이클 최적화 Hook 작성

웹 브라우저와 달리 모바일 환경에서는 **앱의 포커스 복귀(백그라운드 ➔ 포그라운드)**와 **네트워크 끊김 후 재연결**에 대한 감지를 별도로 주입해 주어야 React Query의 자동 리페치 기능이 완벽하게 작동합니다.

### 2.1 Online Status Manager Hook 작성 (`hooks/useOnlineManager.ts`)
기기가 인터넷에 다시 연결되었을 때 데이터가 자동으로 최신화되도록 설정합니다.

```typescript
import { useEffect } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { onlineManager } from '@tanstack/react-query';

export function useOnlineManager() {
  useEffect(() => {
    // NetInfo 이벤트 리스너를 React Query의 onlineManager에 연동
    return onlineManager.setEventListener((setOnline) => {
      return NetInfo.addEventListener((state) => {
        setOnline(!!state.isConnected);
      });
    });
  }, []);
}
```

### 2.2 Focus Manager Hook 작성 (`hooks/useAppState.ts`)
유저가 홈 화면에 나갔다가 앱으로 복귀했을 때 즉시 최신 데이터를 불러올 수 있도록 앱 상태(`AppState`)를 감지해줍니다.

```typescript
import { useEffect } from 'react';
import { AppState, AppStateStatus, Platform } from 'react-native';
import { focusManager } from '@tanstack/react-query';

export function useAppState(onAppStateChange: (status: AppStateStatus) => void) {
  useEffect(() => {
    const subscription = AppState.addEventListener('change', onAppStateChange);
    return () => subscription.remove();
  }, [onAppStateChange]);
}

// AppState 변경 시 호출될 콜백 함수 정의용 헬퍼
export function onAppStateChange(status: AppStateStatus) {
  if (Platform.OS !== 'web') {
    focusManager.setFocused(status === 'active');
  }
}
```

---

## 3. Root Layout 설정 (QueryClientProvider 등록)

모든 하위 화면에서 React Query를 사용할 수 있게 최상위 레이아웃 파일(`app/_layout.tsx`)에서 `QueryClient` 인스턴스를 만들고 `QueryClientProvider`로 감싸줍니다.

```tsx
// app/_layout.tsx
import React from 'react';
import { Slot } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useOnlineManager } from '../hooks/useOnlineManager';
import { useAppState, onAppStateChange } from '../hooks/useAppState';

// 1. QueryClient 글로벌 설정
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2, // 실패 시 재시도 횟수
      refetchOnWindowFocus: true, // 포커스 시 자동 리페치 (아래 훅과 연계)
      staleTime: 1000 * 60 * 5, // 5분 동안 캐시 데이터를 fresh한 상태로 인지
    },
  },
});

export default function RootLayout() {
  // 2. 모바일 특화 라이프사이클 이벤트 연동 훅 실행
  useOnlineManager();
  useAppState(onAppStateChange);

  return (
    <QueryClientProvider client={queryClient}>
      <Slot />
    </QueryClientProvider>
  );
}
```

---

## 4. 실제 활용 예제 (CRUD)

`axios`와 조합하여 데이터를 조회하거나 서버 상태를 조작하는 구체적인 예시 코드입니다.

### 4.1 데이터 조회 (Read) - `useQuery`
트윗 목록을 서버에서 동적으로 가져와 렌더링하는 예제입니다.

```tsx
// components/TweetList.tsx
import React from 'react';
import { View, Text, FlatList, ActivityIndicator, Pressable } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useApiClient } from '../app/api'; // 이전 턴에 작성된 커스텀 Axios Hook

interface Tweet {
  id: string;
  text: string;
  user: { name: string };
}

export default function TweetList() {
  const api = useApiClient();

  // 1. useQuery 선언
  const { data: tweets, isLoading, isError, refetch, isRefetching } = useQuery<Tweet[]>({
    queryKey: ['tweets'], // 캐싱을 식별할 키
    queryFn: async () => {
      const response = await api.get('/tweets');
      return response.data;
    },
  });

  if (isLoading) {
    return <ActivityIndicator size="large" className="mt-10" />;
  }

  if (isError) {
    return <Text className="text-red-500 text-center mt-10">데이터를 불러오지 못했습니다.</Text>;
  }

  return (
    <FlatList
      data={tweets}
      keyExtractor={(item) => item.id}
      refreshing={isRefetching}
      onRefresh={refetch} // 당겨서 새로고침 기능 바인딩
      renderItem={({ item }) => (
        <View className="p-4 border-b border-slate-200 bg-white">
          <Text className="font-bold text-slate-900">{item.user.name}</Text>
          <Text className="text-slate-700 mt-1">{item.text}</Text>
        </View>
      )}
    />
  );
}
```

### 4.2 데이터 변경 (Create/Update/Delete) - `useMutation`
새로운 트윗을 작성한 뒤, 목록 화면 캐시 데이터를 갱신(`invalidateQueries`)하여 화면에 즉시 보이게 처리하는 구조입니다.

```tsx
// components/CreateTweet.tsx
import React, { useState } from 'react';
import { View, TextInput, Pressable, Text, ActivityIndicator } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiClient } from '../app/api';

export default function CreateTweet() {
  const [text, setText] = useState('');
  const api = useApiClient();
  const queryClient = useQueryClient();

  // 1. useMutation 선언
  const mutation = useMutation({
    mutationFn: async (newTweetText: string) => {
      const response = await api.post('/tweet', { text: newTweetText });
      return response.data;
    },
    onSuccess: () => {
      // 2. 트윗 업로드 성공 시, 기존 트윗 목록 캐시를 무효화하여 강제 리페치 유도
      queryClient.invalidateQueries({ queryKey: ['tweets'] });
      setText(''); // 입력란 리셋
    },
    onError: (error) => {
      console.error('트윗 전송 실패:', error);
    },
  });

  const handleSend = () => {
    if (!text.trim()) return;
    mutation.mutate(text.trim());
  };

  return (
    <View className="p-4 bg-white border-b border-slate-200">
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder="무슨 일이 일어나고 있나요?"
        className="bg-slate-100 p-3 rounded-xl text-slate-800 text-sm"
        multiline
      />
      <Pressable
        onPress={handleSend}
        disabled={mutation.isPending || !text.trim()}
        className={`mt-2 py-2 rounded-full flex-row justify-center items-center ${
          text.trim() ? 'bg-sky-500' : 'bg-slate-200'
        }`}
      >
        {mutation.isPending ? (
          <ActivityIndicator size="small" color="#ffffff" />
        ) : (
          <Text className="text-white font-bold">게시하기</Text>
        )}
      </Pressable>
    </View>
  );
}
```

---

## 5. 💡 Zustand vs React Query 역할 분담 가이드

모바일 애플리케이션의 복잡한 상태를 관리할 때 두 라이브러리를 아래 원칙으로 혼합해서 사용하면 매우 깔끔하고 고성능의 코드를 작성할 수 있습니다.

| 상태 종류 | 설명 | 추천 라이브러리 |
| :--- | :--- | :--- |
| **서버 상태 (Server State)** | DB나 백엔드 서버에 저장되어 있고 API 호출을 통해 조작해야 하는 데이터 (예: 피드 목록, 댓글 내역, 상대 유저 프로필 등) | **React Query** (자동 캐싱, 오프라인 지원, 로딩/에러 상태 관리의 편의성) |
| **클라이언트 상태 (Client State)** | 앱 화면의 로컬 UI 제어 및 영속성 기기 저장 값 (예: 다크모드 여부, 로그인된 JWT 토큰, 알림 모달 노출 유무, 임시 로컬 드래프트 등) | **Zustand** (가볍고 빠르며 AsyncStorage 연동이 간편함) |

* **Zustand 예시**: 로그인 세션 정보(`jwt`, `userProfile`), 모바일 로컬 설정 값 저장 등
* **React Query 예시**: 홈 피드 데이터 가져오기, 쪽지 대화 목록 및 내용 조회, 트윗 업로드/좋아요 추가 등
