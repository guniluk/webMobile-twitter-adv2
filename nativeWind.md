# NativeWind CSS (v4) 적용 및 설정 가이드

이 가이드는 **Expo Mobile (React Native)** 환경에서 **Tailwind CSS** 문법을 그대로 사용하여 화면을 스타일링할 수 있게 도와주는 **NativeWind (v4)**를 적용하기 위한 단계별 절차를 순서대로 자세하고 쉽게 정리한 문서입니다.

NativeWind v4는 빌드 타임에 Tailwind CSS 스타일 코드를 React Native `StyleSheet`로 파싱 및 변환하여, 런타임 성능을 극대화하면서도 일관된 스타일링 환경을 제공합니다.

---

## 📌 NativeWind 빌드 & 실행 구조 요약

```mermaid
flowchart TD
    TailwindCode["Tailwind Utility Class (예: className='flex-1 bg-blue-500')"] --> Metro["Metro Bundler + withNativeWind"]
    Metro --> Babel["Babel Preset (nativewind/babel)"]
    Babel --> Transform["React Native StyleSheet 객체로 자동 변환"]
    Transform --> NativeEngine["iOS / Android Native UI 렌더링"]
```

---

## 1단계: 필수 패키지 설치

Expo 프로젝트의 디렉토리(여기서는 `mobile/`)로 이동한 후 아래 패키지들을 설치합니다. NativeWind v4는 최적의 성능을 위해 `react-native-reanimated`와 `react-native-safe-area-context`를 함께 사용합니다.

```bash
# 1. Expo CLI를 이용한 필수 패키지 설치 (안정적인 버전 자동 설정)
npx expo install nativewind react-native-reanimated react-native-safe-area-context

# 2. 개발 의존성으로 Tailwind CSS 설치 (v4는 tailwindcss v3.x 계열과 호환)
npm install --save-dev tailwindcss@^3.4.17
```

---

## 2단계: Tailwind 설정 파일 생성 및 변경 (`tailwind.config.js`)

Tailwind CSS가 프로젝트 내의 어떤 파일들에서 클래스명을 스캔할 것인지 지정하고, NativeWind 프리셋을 연결합니다.

1. **설정 파일 생성** (파일이 없다면 실행):
   ```bash
   npx tailwindcss init
   ```
2. **`tailwind.config.js` 수정**:
   루트의 `tailwind.config.js`를 다음과 같이 수정하여 NativeWind의 프리셋(`nativewind/preset`)을 등록하고, 컴포넌트들이 위치할 파일 경로(`content`)를 올바르게 작성합니다.

   ```javascript
   /** @type {import('tailwindcss').Config} */
   module.exports = {
     // tailwind 클래스를 사용할 대상 파일들의 경로 지정
     content: [
       "./app/**/*.{js,jsx,ts,tsx}",
       "./components/**/*.{js,jsx,ts,tsx}",
     ],
     // NativeWind를 Tailwind CSS와 연동해주는 핵심 프리셋
     presets: [require("nativewind/preset")],
     theme: {
       extend: {},
     },
     plugins: [],
   }
   ```

---

## 3단계: Babel 설정 변경 (`babel.config.js`)

Babel 컴파일러가 Tailwind 클래스들을 파싱하여 리액트 네이티브 스타일 객체로 변환할 수 있도록 바벨 프리셋을 구성해야 합니다.

* **`babel.config.js` 수정**:
  `babel-preset-expo`에 `jsxImportSource: "nativewind"` 설정을 추가하고, `nativewind/babel` 프리셋을 플러그인 리스트 하단에 설정해 줍니다.

  ```javascript
  module.exports = function (api) {
    api.cache(true);
    return {
      presets: [
        // jsxImportSource 설정을 통해 JSX가 NativeWind의 스타일 래퍼를 사용하도록 지시
        ["babel-preset-expo", { jsxImportSource: "nativewind" }],
        "nativewind/babel",
      ],
    };
  };
  ```

---

## 4단계: Metro 번들러 설정 변경 (`metro.config.js`)

Metro가 빌드 타임에 CSS 파일을 감지하고 NativeWind 빌드 프로세스를 실행할 수 있도록 통합 설정을 지정해 줍니다.

* **`metro.config.js` 수정**:
  `withNativeWind` 헬퍼 함수를 사용하여 설정을 래핑하고, 전역 스타일을 주입할 CSS 파일 경로(`input: "./global.css"`)를 기입합니다.

  ```javascript
  const { getDefaultConfig } = require("expo/metro-config");
  const { withNativeWind } = require("nativewind/metro");

  const config = getDefaultConfig(__dirname);

  // NativeWind 메트로 설정 적용 (엔트리 CSS 파일 지정)
  module.exports = withNativeWind(config, { input: "./global.css" });
  ```

---

## 5단계: 전역 CSS 파일 생성 및 임포트

실제 브라우저 환경처럼 Tailwind의 기본 지시문들을 담아낼 전역 CSS 파일이 필요합니다.

1. **`global.css` 파일 생성** (`metro.config.js`에서 지정한 경로와 동일해야 함):
   `mobile/global.css` 파일을 생성하고 아래의 핵심 지시문을 작성합니다.
   ```css
   @tailwind base;
   @tailwind components;
   @tailwind utilities;
   ```

2. **최상위 엔트리 파일에서 CSS 임포트**:
   Expo Router 프로젝트의 경우 최상위 레이아웃 파일인 `app/_layout.tsx` (혹은 `app/_layout.jsx`)의 최상단에서 해당 CSS 파일을 로드합니다.
   ```typescript
   // app/_layout.tsx
   import "../global.css"; // 경로에 주의하세요.
   import { Slot } from "expo-router";

   export default function RootLayout() {
     return <Slot />;
   }
   ```

---

## 6단계: TypeScript 타입 정의 추가 (`nativewind-env.d.ts`)

TypeScript 환경에서 컴포넌트의 `className` 속성을 사용할 때 발생하는 타입 오류(속성이 존재하지 않음 등)를 방지하기 위해 타입 가이드 선언이 필요합니다.

* **`nativewind-env.d.ts` 생성**:
  프로젝트 루트 폴더에 아래의 코드를 담은 파일을 생성합니다.
  ```typescript
  /// <reference types="nativewind/types" />
  ```
  > [!NOTE]
  > 만약 타입 검사 에러가 지속된다면 `tsconfig.json` 파일의 `"include"` 항목에 `"nativewind-env.d.ts"`가 포함되어 있는지 점검하세요.

---

## 7단계: 스타일 테스트 및 컴포넌트 구현 예시

모든 설정이 완료되었습니다! 이제 React Native 컴포넌트에서 일반 웹 개발처럼 `className`을 마음껏 활용할 수 있습니다.

```tsx
import React from 'react';
import { Text, View, Pressable } from 'react-native';

export default function ExampleScreen() {
  return (
    // 'flex-1 items-center justify-center bg-slate-900' 클래스로 화면 가운데 정렬 및 어두운 배경 적용
    <View className="flex-1 items-center justify-center bg-slate-900 p-6">
      
      <Text className="text-3xl font-extrabold text-white tracking-wider mb-2">
        NativeWind v4
      </Text>
      
      <Text className="text-slate-400 text-center mb-6 max-w-xs">
        이제 Expo 프로젝트에서도 편리한 Tailwind CSS 스타일 시스템을 만끽해보세요!
      </Text>

      {/* active:scale-95 등의 터치 이벤트 상태 클래스도 네이티브에서 그대로 작동 */}
      <Pressable className="bg-sky-500 active:bg-sky-600 active:scale-95 px-6 py-3 rounded-full transition-all">
        <Text className="text-white font-semibold text-base">시작하기</Text>
      </Pressable>
      
    </View>
  );
}
```

---

## 💡 문제 해결 및 유용한 팁 (Troubleshooting)

### 1. 스타일이 실시간으로 반영되지 않거나 오류가 날 때
NativeWind는 빌드 시점에 코드를 정적으로 분석하므로 설정 파일을 바꾼 뒤에는 반드시 **캐시를 비우고 다시 실행**해야 합니다.
```bash
npx expo start -c
```

### 2. VS Code에서 Tailwind CSS 자동완성(IntelliSense) 활성화
VS Code 사용자라면 `Tailwind CSS IntelliSense` 플러그인을 권장합니다. 기본 설정으로는 `.tsx` 등에서 자동완성이 뜨지 않을 수 있으므로 VS Code의 `settings.json`에 다음 설정을 추가하세요.
```json
"tailwindCSS.includeLanguages": {
  "typescriptreact": "html",
  "javascriptreact": "html"
}
```

### 3. 웹(Web) 대응 시 최적화
NativeWind는 모바일 앱뿐만 아니라 React Native Web을 통한 웹 환경도 기본적으로 지원합니다. 웹 빌드 시 Tailwind의 강력한 미디어 쿼리(`md:`, `lg:`)와 호버 효과(`hover:`)를 손쉽게 모바일 앱과 공유할 수 있습니다.
