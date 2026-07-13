# Arcjet 보안 라이브러리 도입 및 설정 가이드 (Arcjet Integration Guide)

이 가이드는 애플리케이션의 보안(Rate Limiting, Bot Protection, WAF/Shield 등)을 강화하기 위해 **Arcjet** 라이브러리를 정상적으로 도입하고 동작시키기 위한 순서별 작업 절차를 정리한 문서입니다.

Arcjet은 **서버 사이드(Backend)**에서 실행되어 API 요청을 필터링하는 보안 솔루션입니다. 따라서 **모바일(Expo) 클라이언트에는 Arcjet SDK를 설치하지 않으며**, 백엔드(Express)에서 보안 필터링을 거친 후 반환되는 응답 코드에 맞게 모바일 클라이언트에서 예외 처리를 진행합니다.

---

## 📌 전체 아키텍처 요약

```mermaid
sequenceDiagram
    participant Mobile as Mobile (Expo)
    participant Backend as Backend (Express)
    participant Arcjet as Arcjet Engine / API

    Mobile->>Backend: API Request (with Client IP)
    Backend->>Arcjet: Inspect Request (aj.protect)
    Arcjet-->>Backend: Decision (Allow / Deny)

    alt Denied (Rate Limit / Bot / Attack)
        Backend-->>Mobile: Response 403 Forbidden / 429 Too Many Requests
        Mobile->>Mobile: Show Error Message to User (Toast / Alert)
    else Allowed
        Backend->>Backend: Execute Business Logic
        Backend-->>Mobile: Response 200 OK (Data)
    end
```

---

## 1단계: Arcjet 공식 포털 설정

Arcjet 서비스를 이용하기 위해서는 먼저 공식 사이트에서 계정을 생성하고 API Key를 발급받아야 합니다.

1. **Arcjet 가입 및 로그인**
   - [Arcjet 공식 홈페이지(https://arcjet.com)](https://arcjet.com) 또는 [Arcjet 대시보드(https://app.arcjet.com)](https://app.arcjet.com)에 접속하여 가입 및 로그인을 진행합니다.
2. **새로운 사이트(Site) 생성**
   - 대시보드에서 **"Create Site"** 또는 **"New Site"** 버튼을 클릭합니다.
   - 사이트 이름(예: `Twitter-Adv-Dev`)을 설정하고, 개발 환경(Localhost) 및 프로덕션 환경의 도메인을 입력하여 사이트를 등록합니다.
3. **API Key (`ARCJET_KEY`) 복사**
   - 사이트 생성이 완료되면 화면에 `ARCJET_KEY` (형식: `ajkey_...`)가 노출됩니다.
   - 이 키는 백엔드 서버의 환경 변수로 설정해야 하므로 안전한 곳에 복사해 둡니다.

---

## 2단계: Backend (Express.js) 설정 및 구현

백엔드 서버(`Desktop/webMobile-twitter-adv/backend`)에 Arcjet SDK를 설치하고 보호 규칙을 적용합니다.

### 1. SDK 패키지 설치

백엔드 프로젝트 경로(`Desktop/webMobile-twitter-adv/backend`) 터미널에서 다음 명령어를 실행하여 SDK를 설치합니다.

```bash
npm install @arcjet/node
```

### 2. 환경 변수(`.env`) 설정

`backend/.env` 파일에 복사해 둔 Arcjet API Key를 추가합니다.

```env
# backend/.env
PORT=5001
MONGO_URI=mongodb://localhost:27017/twitter-adv
JWT_SECRET=your_jwt_secret_key
# Arcjet API Key 추가
ARCJET_KEY=ajkey_your_actual_key_here
```

### 3. Express 미들웨어 설정 및 예시 코드

Arcjet을 공통 미들웨어로 분리하거나 특정 라우터에 개별 적용할 수 있습니다. 여기서는 미들웨어 형태로 구현하는 모범 사례를 제시합니다.

#### (1) Arcjet 인스턴스 생성 및 규칙 정의 (`backend/src/config/arcjet.js`)

보안 규칙(SQL 인젝션 및 XSS 방어, 봇 차단, Rate Limit)을 정의합니다.

```javascript
import arcjet, { shield, detectBot, tokenBucket } from "@arcjet/node";
import dotenv from "dotenv";

dotenv.config();

if (!process.env.ARCJET_KEY) {
  console.warn(
    "⚠️ ARCJET_KEY가 설정되지 않았습니다. Arcjet 보안 모듈이 정상 동작하지 않을 수 있습니다.",
  );
}

export const aj = arcjet({
  key: process.env.ARCJET_KEY,
  characteristics: ["ip.src"], // 클라이언트 IP를 기준으로 추적
  rules: [
    // 1. Shield (SQL Injection, XSS, 공통 웹 취약점 방어)
    shield({ mode: "LIVE" }),

    // 2. Bot Protection (일반적인 스크래퍼 및 크롤러 차단, 검색엔진 크롤러는 허용)
    detectBot({
      mode: "LIVE",
      allow: [
        "CATEGORY:SEARCH_ENGINE", // Google, Bing 등 검색 크롤러 허용
      ],
    }),

    // 3. Rate Limiting (속도 제한: 1분당 최대 60회 요청 허용)
    tokenBucket({
      mode: "LIVE",
      refillRate: 60,
      interval: 60, // 60초 (1분)
      capacity: 60,
    }),
  ],
});
```

#### (2) Express 미들웨어 적용 (`backend/src/middleware/authSecurity.js` 등)

라우트에 적용할 공통 보안 미들웨어를 생성합니다.

```javascript
import { aj } from "../config/arcjet.js";

export const securityGuard = async (req, res, next) => {
  try {
    const decision = await aj.protect(req);

    // 차단 결정이 내려진 경우
    if (decision.isDenied()) {
      if (decision.reason.isRateLimit()) {
        return res.status(429).json({
          success: false,
          error: "Too Many Requests",
          message: "요청 횟수가 너무 많습니다. 잠시 후 다시 시도해 주세요.",
        });
      }

      if (decision.reason.isBot()) {
        return res.status(403).json({
          success: false,
          error: "Forbidden Bot",
          message:
            "비정상적인 자동화 도구(봇)의 접근이 감지되어 차단되었습니다.",
        });
      }

      // Shield WAF 또는 기타 차단 사유
      return res.status(403).json({
        success: false,
        error: "Forbidden",
        message:
          "보안 취약점 또는 비정상적인 요청 감지로 인해 접근이 거부되었습니다.",
      });
    }

    // 허용된 경우 다음 로직 실행
    next();
  } catch (error) {
    console.error("Arcjet 미들웨어 오류:", error);
    // 보안 모듈 통신 실패 시 서비스 가용성을 위해 통과(Fail-Open)하거나 안전하게 차단(Fail-Close)할 수 있습니다.
    // 일반적으로는 에러 발생 시 비즈니스 연속성을 위해 next()로 통과시킵니다.
    next();
  }
};
```

#### (3) 서버 엔트리에 프록시 신뢰 설정 (`backend/src/server.js`)

백엔드가 로드밸런서나 리버스 프록시(Nginx, Cloudflare, Render, Vercel 등) 뒤에 있는 경우, 클라이언트의 실제 IP를 읽을 수 있도록 **Express 프록시 신뢰** 설정을 반드시 활성화해야 합니다.

```javascript
import express from "express";
import cors from "cors";
import { securityGuard } from "./middleware/authSecurity.js";
import authRoutes from "./routes/auth.js";

const app = express();

// 중요: 프록시 서버 뒤에서 클라이언트의 실제 IP를 감지하도록 설정
app.set("trust proxy", true);

app.use(cors());
app.use(express.json());

// 보안이 필요한 모든 라우터 또는 특정 민감 API(예: 로그인, 가입)에 미들웨어 적용
app.use("/api", securityGuard);

app.use("/api/auth", authRoutes);

// ... 기존 서버 설정 및 Listen 코드
```

---

## 3단계: Mobile (Expo / React Native) 설정 및 에러 핸들링

모바일 클라이언트(`Desktop/webMobile-twitter-adv/mobile`)는 클라이언트 사이드이므로 Arcjet SDK를 사용하지 않습니다. 단, 백엔드 서버에서 내리는 차단 응답(403, 429)을 프론트엔드에서 적절히 사용자에게 표시해 주어야 합니다.

### 1. API 호출 시 HTTP 상태 코드 기반 예외 처리

백엔드 API를 호출하는 비동기 함수(fetch API 사용 시)에서 HTTP status 코드를 분기 처리하여 예외 대응을 구성합니다.

```javascript
// mobile/src/services/api.js 또는 컴포넌트 내 fetch 예시
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert } from "react-native";

const BACKEND_URL = "ip_address/api"; // 로컬 개발 시 백엔드 실제 IP 주소 사용

export const fetchProtectedData = async (endpoint) => {
  try {
    const token = await AsyncStorage.getItem("userToken");
    const response = await fetch(`${BACKEND_URL}${endpoint}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });

    // 1. 요청 제한 초과 (Rate Limit - 429)
    if (response.status === 429) {
      const data = await response.json();
      Alert.alert(
        "요청 제한",
        data.message || "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
      );
      throw new Error("Rate limit exceeded");
    }

    // 2. 접근 권한 없음 / 봇 감지 차단 (Forbidden - 403)
    if (response.status === 403) {
      const data = await response.json();
      Alert.alert(
        "접근 거부",
        data.message || "비정상적인 접근이 감지되어 요청이 거부되었습니다.",
      );
      throw new Error("Access denied by security shield");
    }

    if (!response.ok) {
      throw new Error("서버 에러가 발생했습니다.");
    }

    return await response.json();
  } catch (error) {
    console.error("API 요청 오류:", error);
    throw error;
  }
};
```

### 2. 로컬 개발 환경 테스트 팁 (Expo Emulator/Simulator)

- **localhost 사용 금지**: 시뮬레이터(iOS)나 에뮬레이터(Android) 혹은 실기기 테스트 시 API 요청 주소로 `localhost` 나 `127.0.0.1`을 사용할 경우 루프백 IP로 동작하여 Arcjet이 로컬 호스트 테스트 모드로 동작하거나, 모바일 기기에서 백엔드 서버에 접속이 안 될 수 있습니다.
- **실제 내부 IP 주소 지정**: 모바일 기기와 백엔드가 같은 Wi-Fi망에 연결되어 있는 경우, 백엔드 실행 컴퓨터의 사설 IP 주소(예: `http://ip_address:5001`)로 API 엔드포인트를 입력해야 합니다.
- **헤더 위조 테스트**: 로컬 테스트 중에 특정 IP 차단이나 Rate Limit이 제대로 일어나는지 검증하려면, Expo 앱의 fetch 요청 헤더에 임의의 클라이언트 IP인 `x-forwarded-for: 8.8.8.8` 등을 추가하여 모의 테스트를 진행할 수 있습니다.

---

## 4단계: 정상 동작 확인 체크리스트

모든 구현을 마친 후 다음 항목들을 체크하여 정상 작동 여부를 검증하세요.

1. [ ] 백엔드 서버 구동 시 로그 상에 `ARCJET_KEY` 관련 경고가 뜨지 않는가?
2. [ ] 포스트맨(Postman) 또는 모바일 클라이언트에서 비정상적인 대량 요청을 빠르게 60회 이상 보냈을 때 백엔드가 `429 Too Many Requests` 상태 코드를 정상적으로 반환하는가?
3. [ ] WAF 기능 검증을 위해 쿼리 스트링에 SQL 인젝션 패턴(예: `?search=1' OR '1'='1`)을 넣어 백엔드 API에 보냈을 때 `403 Forbidden` 차단 처리가 되는가?
4. [ ] 403 및 429 에러 발생 시 모바일 화면상에 유저 친화적인 Alert 창이나 토스트 메시지가 올바르게 출력되는가?
