# 🎨 Tailwind CSS & NativeWind 최신 세팅 가이드

이 가이드는 **Web Frontend (Vite + Tailwind CSS v4)** 및 **Mobile Frontend (Expo Router + NativeWind v4)** 환경에서 Tailwind CSS를 가장 최신의 표준 방법으로 세팅하고 최적화하는 과정을 다룹니다.

---

## 📌 목차
1. [Web Frontend (Vite + Tailwind CSS v4) 세팅](#1-web-frontend-vite--tailwind-css-v4-세팅)
2. [Mobile Frontend (Expo + NativeWind v4) 세팅](#2-mobile-frontend-expo--nativewind-v4-세팅)
3. [💡 셋업 및 런타임 트러블슈팅](#-셋업-및-런타임-트러블슈팅)

---

## 1. Web Frontend (Vite + Tailwind CSS v4) 세팅

Tailwind CSS v4는 **CSS-First** 아키텍처를 도입하여 복잡한 `tailwind.config.js` 자바스크립트 설정 파일이 필요 없으며, Vite 빌드 프로세스에 네이티브 플러그인 형태로 통합되어 비약적인 빌드 속도 향상을 제공합니다.

### Step 1: 필수 패키지 설치
Vite React 프로젝트 루트(이 프로젝트의 경우 `frontend/` 폴더)에서 다음 명령어를 실행하여 Tailwind v4 엔진과 전용 Vite 플러그인을 설치합니다.
```bash
npm install tailwindcss @tailwindcss/vite
```

### Step 2: Vite 설정 파일 수정 (`vite.config.js`)
Vite 빌드 파이프라인이 Tailwind v4를 처리할 수 있도록 `@tailwindcss/vite` 플러그인을 등록합니다.
```javascript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite'; // 1. 플러그인 임포트

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(), // 2. 플러그인 적용
  ],
});
```

### Step 3: 메인 CSS 파일 설정 (`src/index.css`)
기존에 존재하던 복잡한 설정이나 `@tailwind` 지시어들을 지우고, 단 **한 줄**의 import 문으로 대체합니다.
```css
@import "tailwindcss";
```

### Step 4: 사용자 정의 테마 및 설정 (v4 방식)
v4 버전에서는 `tailwind.config.js` 대신 메인 CSS 파일 내에서 CSS 변수를 사용하여 테마를 확장합니다.
```css
@import "tailwindcss";

@theme {
  /* 새로운 브랜드 컬러 추가 */
  --color-primary: #1da1f2;
  --color-dark-bg: #0b1426;

  /* 글꼴 확장 */
  --font-display: "Outfit", sans-serif;

  /* 애니메이션 추가 */
  --animate-pulse-slow: pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite;
}
```

---

## 2. Mobile Frontend (Expo + NativeWind v4) 세팅

**NativeWind v4**는 React Native 환경에서 Tailwind CSS의 유틸리티 클래스를 빌드 타임에 최적화된 네이티브 스타일 객체로 변환해주는 업계 표준 스타일링 솔루션입니다. NativeWind v4는 내부적으로 **Tailwind CSS v3 컴파일러**를 기반으로 작동합니다.

### Step 1: 필수 패키지 설치
Expo 모바일 프로젝트 루트(이 프로젝트의 경우 `mobile/` 폴더)에서 다음 명령어를 사용하여 NativeWind 및 Tailwind v3 엔진을 설치합니다.
```bash
npm install nativewind@latest tailwindcss@3.4.17
```

### Step 2: Tailwind 설정 파일 생성 및 수정 (`tailwind.config.js`)
React Native 컴포넌트들의 스타일 클래스를 빌드 타임에 스캔하여 스타일을 생성하기 위한 구성입니다.
```javascript
/** @type {import('tailwindcss').Config} */
module.exports = {
  // 1. Tailwind 스타일을 적용할 파일 경로들을 명시합니다. (필수)
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}"
  ],
  // 2. NativeWind 프리셋을 적용합니다.
  presets: [require("nativewind/preset")],
  theme: {
    extend: {},
  },
  plugins: [],
}
```

### Step 3: Metro 번들러 설정 수정 (`metro.config.js`)
NativeWind가 모바일 번들링 프로세스 중에 CSS 클래스를 파싱하여 바인딩하도록 `withNativeWind` 래퍼를 구성합니다.
```javascript
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

// global.css를 엔트리 포인트 파일로 바인딩합니다.
module.exports = withNativeWind(config, { input: "./global.css" });
```

### Step 4: Babel 설정 수정 (`babel.config.js`)
컴포넌트 내 `className` 속성을 모바일 런타임에 호환되는 네이티브 스타일로 치환하기 위한 Babel 변환 규칙을 등록합니다.
```javascript
module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      // 1. jsxImportSource를 nativewind로 지정
      ["babel-preset-expo", { jsxImportSource: "nativewind" }],
      // 2. NativeWind 바벨 플러그인 추가
      "nativewind/babel",
    ],
  };
};
```

### Step 5: 글로벌 CSS 파일 생성 (`global.css`)
모바일 루트 폴더에 `global.css` 파일을 생성하고 Tailwind 기본 디렉티브를 선언합니다.
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

### Step 6: TypeScript 지원 파일 추가 (`nativewind-env.d.ts`)
프로젝트 루트에 `nativewind-env.d.ts` 파일을 생성하여 컴포넌트 속성인 `className`에 관한 타입 컴파일 경고를 차단합니다.
```typescript
/// <reference types="nativewind/types" />
```

### Step 7: 엔트리 포인트에서 CSS 로드 및 사용 (`app/_layout.tsx`)
Expo Router의 루트 레이아웃 등 최상위 진입부 파일에서 `global.css`를 최상단에 임포트합니다.
```typescript
import "../global.css"; // 1. 상대 경로로 CSS 로드
import { Stack } from "expo-router";
import { Text, View } from "react-native";

export default function RootLayout() {
  return (
    <View className="flex-1 items-center justify-center bg-slate-950">
      <Text className="text-xl font-bold text-sky-500">
        NativeWind v4 연동 성공!
      </Text>
      <Stack />
    </View>
  );
}
```

---

## 💡 셋업 및 런타임 트러블슈팅

### 1. 스타일이 모바일 화면에 즉시 적용되지 않고 먹통일 때
NativeWind는 빌드 캐시를 적극적으로 활용하므로 설정 변경 시 캐시 충돌이 잦습니다. 이 경우 Expo 스타트 명령에 캐시 초기화 플래그를 붙여서 켭니다.
```bash
npx expo start -c
```
그래도 반영되지 않는다면 모바일 폴더의 `.expo/` 캐시 폴더를 아예 삭제한 뒤 재구동합니다.

### 2. VS Code에서 `className` 속성에 노란 줄(경고) 또는 자동 완성이 안 뜰 때
* **경고 발생 시**: 프로젝트 루트(혹은 `mobile/` 폴더)에 `nativewind-env.d.ts` 파일이 정상적으로 존재하며 컴파일 범위에 들어있는지 확인하세요.
* **자동 완성 미작동 시**: VS Code Extention인 **Tailwind CSS IntelliSense**를 설치한 후, `settings.json` 파일에 아래 설정을 추가합니다:
  ```json
  "tailwindCSS.includeLanguages": {
    "typescript": "javascript",
    "typescriptreact": "javascript"
  }
  ```

### 3. NativeWind에서 반응형 웹 스타일(예: `md:flex-row`) 처리
NativeWind v4는 웹과 모바일의 반응형 단점을 극복하기 위해 반응형 프리픽스를 지원합니다. 단, 모바일 가로/세로 화면 모드 변경이 일어날 때 원활하게 동기화되도록 `withNativeWind`를 통해 빌드된 스타일시트 환경을 항상 모니터링하는 것이 좋습니다.
