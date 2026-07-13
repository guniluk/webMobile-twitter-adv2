# Clerk 인증 도입 및 설정 가이드 (Clerk Authentication Guide)

이 가이드는 애플리케이션의 사용자 인증 및 세션 관리(User Authentication & Session Management)를 위해 **Clerk** 서비스를 도입하고 동작시키기 위한 순서별 작업 절차를 정리한 문서입니다.

Clerk은 사용자 가입, 로그인, 세션 상태 관리, 프로필 관리 등의 작업을 대시보드와 SDK를 통해 원스톱으로 처리해 주는 풀스택 인증 솔루션입니다. 

---

## 📌 전체 인증 아키텍처 요약

```mermaid
sequenceDiagram
    participant Mobile as Mobile (Expo)
    participant ClerkAPI as Clerk Auth API
    participant Backend as Backend (Express)

    Mobile->>ClerkAPI: Login Request (Email/Password, Social)
    ClerkAPI-->>Mobile: Response session & User Data
    
    Note over Mobile: Client stores token securely via expo-secure-store

    Mobile->>Backend: API Request + Authorization Bearer <Session Token>
    Backend->>ClerkAPI: Validate Token JWT
    ClerkAPI-->>Backend: Validated Payload (userId)
    
    alt Authorized
        Backend-->>Mobile: 200 OK Response
    else Unauthorized
        Backend-->>Mobile: 401 Unauthorized Response
    end
```

---

## 1단계: Clerk 공식 포털 설정

Clerk 계정을 생성하고 프로젝트의 API Key 세팅을 진행합니다.

1. **Clerk 가입 및 어플리케이션 생성**
   - [Clerk Dashboard(https://dashboard.clerk.com)](https://dashboard.clerk.com)에 로그인합니다.
   - **"Create Application"**을 클릭하여 새로운 프로젝트를 생성합니다.
2. **로그인 수단(Sign-in Options) 설정**
   - 사용자 가입/로그인 수단으로 사용할 항목(Email, Phone, Password, Social Login - Google/Apple 등)을 체크하고 활성화합니다.
3. **API Keys 복사**
   - 어플리케이션이 생성되면 대시보드의 **API Keys** 메뉴로 이동합니다.
   - `CLERK_PUBLISHABLE_KEY` (형식: `pk_test_...`)와 `CLERK_SECRET_KEY` (형식: `sk_test_...`)를 복사해 둡니다.
     * Publishable Key: 프론트엔드(Expo) 및 백엔드 둘 다 사용
     * Secret Key: **백엔드(Express)에서만** 사용 (절대 외부로 유출 금지)

---

## 2단계: Backend (Express.js) 설정 및 구현

백엔드 서버(`Desktop/webMobile-twitter-adv/backend`)가 Clerk을 사용해 API 요청 헤더에 실려오는 JWT(Session Token)를 검증하도록 구성합니다.

### 1. SDK 패키지 설치
백엔드 폴더 경로에서 다음 패키지를 설치합니다.

```bash
npm install @clerk/express
```

### 2. 환경 변수(`.env`) 설정
`backend/.env` 파일에 발급받은 API Key를 설정합니다.

```env
# backend/.env
# Clerk Keys
CLERK_PUBLISHABLE_KEY=pk_test_your_publishable_key_here
CLERK_SECRET_KEY=sk_test_your_secret_key_here
```

### 3. Express 미들웨어 설정 및 예시 코드
Clerk은 들어오는 모든 API 요청의 헤더(`Authorization: Bearer <Token>`)를 감시하고 검증하는 글로벌 미들웨어를 제공합니다.

#### (1) 글로벌 미들웨어 적용 및 인증 확인 예시 (`backend/src/server.js`)
```javascript
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { clerkMiddleware, getAuth } from "@clerk/express";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// 1. Clerk 글로벌 미들웨어 등록 (req 개체에 auth 정보가 자동으로 붙습니다)
app.use(clerkMiddleware());

// 2. 보호가 필요한 API 라우트
app.get("/api/protected-route", (req, res) => {
  // getAuth(req)를 통해 검증된 사용자 정보를 가져옴
  const { userId, sessionId } = getAuth(req);

  // 인증되지 않은 사용자인 경우 401 에러 반환
  if (!userId) {
    return res.status(401).json({
      success: false,
      message: "인증 정보가 올바르지 않거나 로그인 세션이 만료되었습니다."
    });
  }

  // 인증 성공 시 비즈니스 로직 처리
  res.json({
    success: true,
    message: "성공적으로 보호된 데이터를 조회했습니다.",
    data: {
      clerkUserId: userId,
      session: sessionId,
      mockInfo: "Sensitive project data"
    }
  });
});

// 3. (옵션) Clerk Client를 사용하여 백엔드에서 Clerk 유저 상세 정보 가져오기
import { clerkClient } from "@clerk/express";

app.get("/api/profile", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    // Clerk Admin SDK를 사용해 유저의 상세 프로필(이름, 이메일, 메타데이터 등) 조회
    const user = await clerkClient.users.getUser(userId);
    res.json({ success: true, user });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log(`Server started on port ${PORT}`));
```

---

## 3단계: Mobile (Expo / React Native) 설정 및 구현

모바일(Expo) 클라이언트(`Desktop/webMobile-twitter-adv/mobile`)에서 로그인을 진행하고, 발급받은 세션 토큰을 안전하게 관리하며 백엔드 API 요청 시 헤더에 실어 보냅니다.

### 1. SDK 패키지 설치
모바일 폴더 경로에서 Expo CLI 명령어를 통해 Clerk SDK와 암호화 저장소 패키지를 설치합니다.

```bash
npx expo install @clerk/expo expo-secure-store
```

### 2. `app.json` 설정 변경
설치된 네이티브 플러그인이 프로덕션 빌드 및 개발 빌드 시 올바르게 반영되도록 `mobile/app.json`의 `plugins` 항목에 아래 두 패키지를 추가합니다.

```json
{
  "expo": {
    "name": "twitter-adv-mobile",
    "slug": "twitter-adv-mobile",
    "plugins": [
      "expo-secure-store",
      "@clerk/expo"
    ]
  }
}
```

### 3. 환경 변수(`.env`) 설정
`mobile/.env` 파일에 Clerk Publishable Key를 지정합니다. 
> ⚠️ **주의**: Expo 환경에서는 변수명 접두사로 `EXPO_PUBLIC_`를 붙여야 프론트엔드 코드 내부에서 해당 값을 참조할 수 있습니다.

```env
# mobile/.env
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_your_publishable_key_here
EXPO_PUBLIC_API_URL=http://192.168.0.25:5001/api
```

### 4. Root 레이아웃 구성 (`mobile/app/_layout.tsx`)
앱의 최상단에서 `<ClerkProvider>`와 `<ClerkLoaded>`를 래핑하고, 토큰 영구 저장을 위한 `tokenCache`를 연동합니다. `@clerk/expo`는 `expo-secure-store`를 활용하는 토큰 캐시를 내장하고 있으므로 쉽게 주입할 수 있습니다.

```typescript
import "../global.css";
import { Stack } from "expo-router";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { ClerkProvider, ClerkLoaded } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY!;

if (!publishableKey) {
  throw new Error(
    "Missing EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY. Please set it in your .env file."
  );
}

export default function RootLayout() {
  return (
    // tokenCache를 주입하여 앱 재시작 시에도 자동 로그인이 유지되도록 설정합니다.
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <ClerkLoaded>
        <SafeAreaProvider>
          <SafeAreaView style={{ flex: 1 }}>
            <Stack
              screenOptions={{
                headerShown: false,
              }}
            />
          </SafeAreaView>
        </SafeAreaProvider>
      </ClerkLoaded>
    </ClerkProvider>
  );
}
```

### 5. API 호출 시 Clerk 세션 토큰을 헤더에 실어 백엔드로 전송
사용자가 로그인된 후, API 요청을 보낼 때 `useAuth` 훅의 `getToken()`을 호출하여 만료 시간이 연장된 유효한 세션 JWT 토큰을 취득하고 백엔드로 전달합니다.

```javascript
import React, { useEffect, useState } from 'react';
import { View, Text, Button, ActivityIndicator, Alert } from 'react-native';
import { useAuth, useUser } from '@clerk/expo';

export default function ProfileScreen() {
  const { isSignedIn, isLoaded, getToken, signOut } = useAuth();
  const { user } = useUser();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchBackendData = async () => {
    if (!isSignedIn) return;

    setLoading(true);
    try {
      // 1. Clerk으로부터 현재 세션의 JWT 토큰 발급 (캐싱된 토큰 반환 또는 갱신 진행)
      const token = await getToken();

      // 2. 백엔드 API 요청 시 Authorization 헤더 주입
      const response = await fetch(`${process.env.EXPO_PUBLIC_API_URL}/protected-route`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` // Bearer 형식 준수
        }
      });

      if (response.status === 401) {
        Alert.alert("인증 만료", "세션이 만료되었습니다. 다시 로그인 해주세요.");
        signOut();
        return;
      }

      const resJson = await response.json();
      if (resJson.success) {
        setData(resJson.data);
      } else {
        throw new Error(resJson.message);
      }
    } catch (error) {
      console.error(error);
      Alert.alert("오류", "데이터 로드 중 실패했습니다.");
    } finally {
      setLoading(false);
    }
  };

  if (!isLoaded) {
    return <ActivityIndicator size="large" />;
  }

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
      {isSignedIn ? (
        <>
          <Text>환영합니다, {user?.primaryEmailAddress?.emailAddress}님!</Text>
          <Button title="백엔드 보호 데이터 가져오기" onPress={fetchBackendData} />
          {loading && <ActivityIndicator />}
          {data && (
            <View style={{ marginTop: 20, padding: 10, backgroundColor: '#eee' }}>
              <Text>백엔드 수신 정보: {JSON.stringify(data)}</Text>
            </View>
          )}
          <Button title="로그아웃" onPress={() => signOut()} color="red" />
        </>
      ) : (
        <Text>로그인이 필요합니다.</Text>
      )}
    </View>
  );
}
```

---

## 4단계: 정상 동작 확인 체크리스트

설정이 모두 완료된 후 아래 테스트 시나리오대로 정상 동작하는지 확인하세요.

1. [ ] 모바일 앱을 완전히 껐다가 켰을 때 로그인 세션이 유지되는가? (TokenCache / Secure Store 정상 작동 여부)
2. [ ] 모바일 앱에서 회원가입 및 로그인에 성공하면 Clerk Dashboard의 **Users** 목록에 사용자 이메일이 등록되는가?
3. [ ] 로그인하지 않은 상태에서 백엔드 API `/api/protected-route`를 요청했을 때 `401 Unauthorized`를 정상 반환하는가?
4. [ ] 로그인 상태에서 획득한 토큰을 `Authorization: Bearer <Token>` 헤더에 탑재하여 요청했을 때 `200 OK` 및 유효한 유저 정보를 반환하는가?
