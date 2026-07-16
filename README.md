# 🐦 Twitter (X) Advanced - Web & Mobile Fullstack Project

이 프로젝트는 **Express.js** 백엔드, **React/Vite** 웹 프론트엔드, 그리고 **Expo (React Native)** 모바일 클라이언트를 결합하여 완성한 트위터(X) 클론 코딩 및 실시간 1:1 쪽지(Messages) 연동 서비스입니다. 

초보자 분들도 환경 설정부터 로컬 실행까지 한 단계씩 막힘없이 따라 하실 수 있도록 자세하고 쉽게 정리되었습니다.

---

## 📌 목차
- [🛠️ 기술 스택 (Tech Stack)](#-기술-스택-tech-stack)
- [📂 전체 프로젝트 구조 (Directory Structure)](#-전체-프로젝트-구조-directory-structure)
- [🚀 단계별 실행 가이드 (Getting Started)](#-단계별-실행-가이드-getting-started)
- [💬 실시간 쪽지(Messages) 및 알림 기능 소개](#-실시간-쪽지messages-및-알림-기능-소개)
- [📖 핵심 모듈별 상세 기술 가이드](#-핵심-모듈별-상세-기술-가이드)

---

## 🛠️ 기술 스택 (Tech Stack)

이 프로젝트는 모던 풀스택 개발에 필요한 핵심 기술들을 기반으로 정교하게 유기적으로 연결되어 있습니다.

| 구분 | 기술 스택 / 라이브러리 | 주요 용도 및 역할 |
| :--- | :--- | :--- |
| **백엔드 (Backend)** | Node.js (ES Modules), Express.js 5 | 모던 JS 문법 기반의 강건한 REST API & 소켓 서버 구축 |
| | MongoDB & Mongoose ODM | 비정형 데이터 스키마 모델링 및 빠른 도큐먼트 저장소 구축 |
| | `@clerk/express` | 사용자 계정 인증 및 안전한 JWT 세션 연동 |
| | `@arcjet/node` | WAF, API 속도 제한(Rate Limiting), 봇 필터링 통합 보안 |
| | Cloudinary SDK, Multer | 프로필 배너 및 포스트 내 미디어 파일 업로드 및 클라우드 호스팅 |
| | Socket.io | 클라이언트 간 양방향 실시간 메시지 데이터 파이프라인 형성 |
| **웹 프론트 (Web)** | React (Vite 기반 빌드) | 컴포넌트 기반 고성능 단일 페이지 애플리케이션(SPA) |
| | Tailwind CSS v4, Daisy UI | 최신 CSS-in-CSS 기반 반응형 레이아웃 및 인터랙티브 다크 테마 |
| | Zustand, TanStack Query | 미확인 알림 상태 관리 및 비동기 서버 상태 동기화/캐싱 |
| | Socket.io-client | 실시간 사용자 온라인 상태 및 신규 쪽지 백그라운드 수신 |
| | `@clerk/clerk-react` | 보안 클라이언트 인증 프레임워크 연동 |
| **모바일 앱 (Mobile)**| Expo (React Native) v54 | 안드로이드 및 iOS 동시 타겟팅 크로스플랫폼 네이티브 앱 |
| | Expo Router | 파일 시스템 구조 기반 탭 및 하위 동적 내비게이션 라우팅 |
| | NativeWind v4 (Tailwind v3) | Tailwind CSS 문법을 네이티브 스타일 객체로 변환하여 레이아웃 구성 |
| | Context API, TanStack Query | 모바일 인앱 토스트 팝업 제어 및 모바일 비동기 데이터 캐싱 |
| | Socket.io-client | 모바일 백그라운드 소켓 활성화 및 실시간 메시지 푸시 수신 |

[⬆️ 처음 목록으로 이동](#-목차)

---

## 📂 전체 프로젝트 구조 (Directory Structure)

이 프로젝트는 크게 백엔드 API, 웹 화면, 모바일 앱으로 구성되어 분리 보관됩니다.

```
webMobile-twitter-adv/
 ├─ backend/               # Express 백엔드 소스 코드
 │   ├─ src/
 │   │   ├─ config/        # 환경 변수 및 DB 연결 설정
 │   │   ├─ controllers/   # API 비즈니스 핵심 로직
 │   │   ├─ middleware/    # 인증(Clerk), 보안(Arcjet), 파일 파싱(Multer) 미들웨어
 │   │   ├─ models/        # MongoDB (Mongoose) 데이터 스키마
 │   │   ├─ routes/        # API 라우팅 정의
 │   │   └─ server.js      # 백엔드 진입 파일 (Socket.io 초기화 포함)
 │   └─ package.json
 │
 ├─ frontend/              # Vite + React 웹 클라이언트 소스 코드
 │   ├─ src/
 │   │   ├─ components/    # 온라인 사용자, 사이드바, 레이아웃 등 공통 UI
 │   │   ├─ hooks/         # API 요청 훅 (react-query)
 │   │   ├─ store/         # Zustand 알림 상태관리 (notificationStore)
 │   │   ├─ pages/         # 홈 피드, 실시간 쪽지함, 프로필 페이지 등
 │   │   └─ utils/         # API 클라이언트 및 소켓 유틸리티
 │   └─ package.json
 │
 └─ mobile/                # Expo 모바일 앱 소스 코드
     ├─ app/               # Expo Router 기반 탭 및 동적 페이지
     ├─ assets/            # 정적 파일 (로고, 스플래시 이미지)
     ├─ components/        # 리액트 네이티브 공통 컴포넌트 (채팅창 상세 등)
     ├─ context/           # 모바일 전역 알림 Context (ChatContext)
     ├─ hooks/             # 비동기 요청 전용 커스텀 훅
     ├─ utils/             # 소켓 커넥터 및 API 통신 코드
     └─ package.json
```

[⬆️ 처음 목록으로 이동](#-목차)

---

## 🚀 단계별 실행 가이드 (Getting Started)

초보자 분들도 아래의 3단계를 차례대로 따라 하시면 로컬 환경에서 전체 프로젝트를 구동할 수 있습니다.

### Step 1. 저장소 클론 및 패키지 설치

컴퓨터의 터미널(Terminal)을 열고 아래 명령어를 순서대로 입력하여 프로젝트를 가져오고 필요한 도구들을 설치해 줍니다.

```bash
# 1. 프로젝트 폴더로 이동
cd /Users/guniluk/Desktop/CODING/webMobile-twitter-adv

# 2. 백엔드 패키지 설치
cd backend
npm install

# 3. 웹 프론트엔드 패키지 설치
cd ../frontend
npm install

# 4. 모바일 프론트엔드 패키지 설치
cd ../mobile
npm install
```

---

### Step 2. 환경 변수(.env) 세팅하기

각 서비스 폴더 내부(`backend/`, `frontend/`, `mobile/`)에 `.env` 파일을 생성하고 아래의 환경변수를 알맞게 기입해야 서버가 정상 작동합니다.

#### 1) 백엔드 환경변수 파일 생성
* **경로:** `backend/.env`
* **내용:**
  ```env
  PORT=5001
  MONGO_URI=your_mongodb_connection_string
  CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
  CLERK_SECRET_KEY=your_clerk_secret_key
  CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
  CLOUDINARY_API_KEY=your_cloudinary_api_key
  CLOUDINARY_API_SECRET=your_cloudinary_api_secret
  ARCJET_KEY=your_arcjet_key
  NODE_ENV=development
  ```

#### 2) 웹 프론트엔드 환경변수 파일 생성
* **경로:** `frontend/.env`
* **내용:**
  ```env
  VITE_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
  VITE_API_BASE_URL=http://localhost:5001/api
  ```

#### 3) 모바일 앱 환경변수 파일 생성
* **경로:** `mobile/.env`
* **내용:**
  ```env
  EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
  # 컴퓨터의 로컬 IP 주소로 지정해 주는 것이 모바일 기기(실기기) 테스트 시 유리합니다.
  EXPO_PUBLIC_API_BASE_URL=http://[IP_ADDRESS_OF_YOUR_PC]:5001/api
  ```

---

### Step 3. 서버 및 클라이언트 동시 실행하기

서버를 작동시키기 위해 터미널을 여러 개(탭 또는 창) 띄워 각각 아래 명령어를 실행해 줍니다.

#### 📡 1. 백엔드 API 서버 실행 (터미널 1)
```bash
cd /Users/guniluk/Desktop/CODING/webMobile-twitter-adv/backend
npm run dev
```
> **성공 메시지**: `Database connected: cluster...` 와 `Server is running on port 5001`이 표시되면 정상 작동 중입니다.

#### 💻 2. 웹 프론트엔드 실행 (터미널 2)
```bash
cd /Users/guniluk/Desktop/CODING/webMobile-twitter-adv/frontend
npm run dev
```
> **접속 주소**: 브라우저를 열고 `http://localhost:5173` 에 접속합니다.

#### 📱 3. 모바일 Expo 개발 서버 기동 (터미널 3)
```bash
cd /Users/guniluk/Desktop/CODING/webMobile-twitter-adv/mobile
npm run android   # 안드로이드 에뮬레이터에서 실행할 경우
# 또는
npm run ios       # iOS 시뮬레이터에서 실행할 경우
# 또는
npm start         # Expo Go 앱으로 테스트하기 위해 QR 코드를 띄울 경우
```

[⬆️ 처음 목록으로 이동](#-목차)

---

## 💬 실시간 쪽지(Messages) 및 알림 기능 소개

본 프로젝트는 Socket.io를 통하여 웹 사용자(React)와 모바일 사용자(Expo App) 간의 **실시간 1:1 채팅**을 완벽하게 동기화합니다. 사용자가 다른 화면을 보거나 대화창 바깥에 있더라도 똑똑하게 알려주는 스마트 알림 기능이 구현되어 있습니다.

### 🔄 실시간 메세징 아키텍처 흐름

아래 다이어그램은 사용자가 소켓에 등록하고 메시지를 발송할 때 실시간으로 통신하는 전반적인 설계도입니다.

```mermaid
sequenceDiagram
    autonumber
    actor Alice as 웹 사용자 (Alice)
    participant Server as Express 백엔드 & 소켓
    actor Bob as 모바일 사용자 (Bob)

    Note over Alice, Bob: 소켓 연결 등록
    Alice->>Server: register_user (Alice의 userID)
    Server-->>Server: onlineUsers Set에 Alice 추가
    Bob->>Server: register_user (Bob의 userID)
    Server-->>Server: onlineUsers Set에 Bob 추가
    Server->>Alice: get_online_users (온라인 유저 목록 전송)
    Server->>Bob: get_online_users (온라인 유저 목록 전송)

    Note over Alice, Bob: 1:1 실시간 메시지 전송
    Alice->>Server: send_message (대상: Bob, 내용: "안녕!")
    Server->>Bob: new_message_notification_Bob (실시간 메시지 노출)
    Note over Bob: 만약 Bob이 다른 탭이나 화면에 있다면<br/>커스텀 인앱 토스트 알림 활성화
```

### 1) 💻 웹 (Web) 실시간 알림
- 사용자가 `Messages` 페이지 외에 `Home`, `Search` 등 다른 페이지에 있더라도 백그라운드 소켓 리스너가 작동합니다.
- 메시지를 보낸 유저가 온라인 사용자 목록(OnlineUsers)에 있을 경우, 그 유저의 이름 옆에 부드럽게 펄싱되는 **하늘색 종이비행기 아이콘(Send)**이 즉시 표시됩니다.
- 해당 사용자나 비행기 아이콘을 눌러 대화창에 입장하여 메시지를 확인하는 순간 종이비행기 아이콘은 즉시 사라집니다.

### 2) 📱 모바일 (Mobile) 인앱 토스트 배너 알림
- 모바일 사용자가 채팅 목록 화면에 있거나, 아예 다른 탭(`Home`, `Search`, `Notifications` 등)에 머물러 있을 때 실시간 메시지가 도착할 경우 작동합니다.
- 기존의 딱딱한 경고창 대신, 화면 상단에 부드럽게 튀며 내려오는 **다크 슬레이트 반투명 커스텀 인앱 토스트 배너**가 나타납니다.
- 배너는 발신자의 프로필 이미지, 보낸 사람의 이름, 그리고 메시지 본문의 첫 줄을 깔끔하게 보여줍니다.
- 배너를 탭하면 메시지 탭(`messages.tsx`)으로 페이지가 부드럽게 자동 라우팅되며, 해당 사용자와의 대화창 상세 화면이 즉시 열려 바로 소통할 수 있습니다.

[⬆️ 처음 목록으로 이동](#-목차)

---

## 📖 핵심 모듈별 상세 기술 가이드

프로젝트 루트 폴더에는 각 주요 기술적 설정 세부 지침이 정리된 상세 가이드가 준비되어 있습니다. 코드를 확장하거나 수정할 때 유용하게 참고하실 수 있습니다.

* 🛡️ [Arcjet 보안 및 API 속도제한 가이드](file:///Users/guniluk/Desktop/CODING/webMobile-twitter-adv/arcjet.md)
* 🔑 [Clerk 계정 인증 연동 가이드](file:///Users/guniluk/Desktop/CODING/webMobile-twitter-adv/clerk.md)
* ☁️ [Cloudinary 클라우드 미디어 스토리지 연동 가이드](file:///Users/guniluk/Desktop/CODING/webMobile-twitter-adv/cloudinary.md)
* 📦 [Multer 멀티파트 데이터 파싱 가이드](file:///Users/guniluk/Desktop/CODING/webMobile-twitter-adv/multer.md)
* 🎨 [Tailwind CSS & NativeWind v4 세팅 가이드](file:///Users/guniluk/Desktop/CODING/webMobile-twitter-adv/tailwind.md)
* 🎨 [NativeWind v4 앱 스타일링 가이드](file:///Users/guniluk/Desktop/CODING/webMobile-twitter-adv/nativeWind.md)
* 🔄 [TanStack Query 비동기 동기화 가이드](file:///Users/guniluk/Desktop/CODING/webMobile-twitter-adv/tanstack_react_query.md)
* 📡 [Socket.io 실시간 통신 및 알림 아키텍처 가이드](file:///Users/guniluk/Desktop/CODING/webMobile-twitter-adv/socket.io.md)
* 🚀 [Vercel 백엔드 서버리스 배포 설정 가이드](file:///Users/guniluk/Desktop/CODING/webMobile-twitter-adv/vercel_deployment.md)

---

## ✨ 프로젝트 리팩토링 및 아키텍처 개선 사항 (Refactoring & Architecture)

최근 풀스택 코드의 결합도와 성능, 견고함을 높이기 위해 대대적인 구조 리팩토링이 진행되었습니다.

### 1) 📦 공통 모듈 분리 및 중복 제거
*   **공통 `TwitterIcon` 분리**: 기존에 `Sidebar.jsx`와 `Auth.jsx`에 각각 하드코딩 형태로 중복 정의되어 있던 SVG 아이콘 로직을 **[`TwitterIcon.jsx`](file:///Users/guniluk/Desktop/CODING/webMobile-twitter-adv/frontend/src/components/TwitterIcon.jsx)** 공통 컴포넌트로 독립시켜 모듈 재사용성을 극대화하였습니다.

### 2) 🔄 일관성 있는 소켓(Socket) 및 상태 관리 생명주기 제어
*   **수동 리스너 패턴 제거**: `socket.js` 모듈 내에서 수동으로 옵저버 패턴(`listeners` Set 객체, `subscribeOnlineUsers`)을 구현해 다중 구독 시 발생하던 리스너 누수 가능성을 완전히 제거하고, 순수 소켓 인스턴스 싱글톤만 제공하게 변경했습니다.
*   **중앙 집중식 이벤트 바인딩**: 
    *   **웹 (Web)**: 리액트 및 소켓의 단일 진입점인 **[`SocketConnectionHandler.jsx`](file:///Users/guniluk/Desktop/CODING/webMobile-twitter-adv/frontend/src/components/SocketConnectionHandler.jsx)**의 `useEffect` 생명주기 내에서 `get_online_users` 이벤트를 직접 핸들링하도록 통합하였습니다. 소켓 변경 시 Zustand 스토어(`useOnlineStore.setOnlineIds`)로 상태가 안전하게 분배됩니다.
    *   **모바일 (Mobile)**: 개별 `UserAvatar.tsx`에서 소켓을 직접 다중 구독하던 비효율적인 구조를 제거하고, 중앙의 **[`ChatContext.tsx`](file:///Users/guniluk/Desktop/CODING/webMobile-twitter-adv/mobile/context/ChatContext.tsx)**에서 단일 이벤트 리스너를 수립한 뒤, Context를 통해 모든 하위 컴포넌트에 안전하게 온라인 상태를 공유하도록 변경하여 앱 부하를 획기적으로 낮췄습니다.

### 3) 🚀 API 429 (Too Many Requests) 에러 방지 튜닝
*   **백엔드 Rate Limit 완화**: 백엔드 전역 보안 필터인 **[`arcjet.js`](file:///Users/guniluk/Desktop/CODING/webMobile-twitter-adv/backend/src/config/arcjet.js)**의 Token Bucket 용량을 상향(`capacity: 50`, `refillRate: 30`)하여 화면 전환이나 새로고침 시 빈번하게 발생하는 API 차단 오동작을 완화했습니다.
*   **프론트엔드 API 캐싱 튜닝**: 알림 데이터를 리페치하는 쿼리에 **`staleTime: 5000` (5초)** 캐싱 시간을 적용하여, 단시간 내 탭 이동이나 마운트 시 중복 API 요청이 나가는 현상을 원천적으로 차단했습니다.

[⬆️ 처음 목록으로 이동](#-목차)

