# Cloudinary 이미지 업로드 도입 및 설정 가이드 (Cloudinary Integration Guide)

이 가이드는 모바일 및 웹 서비스에서 프로필 이미지, 포스트 커버 사진 등의 미디어 파일을 안전하게 저장하고 호스팅하기 위해 **Cloudinary** 서비스를 도입하고 동작시키기 위한 순서별 작업 절차를 정리한 문서입니다.

보안상 모바일 클라이언트에서 Cloudinary API Secret을 직접 보관하는 것은 위험하므로, **Expo 클라이언트에서 선택한 이미지를 백엔드(Express)로 전송하고, 백엔드에서 Cloudinary SDK를 사용하여 업로드한 후 결과 URL을 반환받는 방식**을 기본 구조로 채택합니다.

---

## 📌 전체 미디어 업로드 아키텍처 요약

```mermaid
sequenceDiagram
    participant Mobile as Mobile (Expo)
    participant Backend as Backend (Express)
    participant Cloudinary as Cloudinary Cloud

    Mobile->>Mobile: Launch Image Picker & Select Image
    Mobile->>Backend: POST /api/upload (FormData: File Buffer)
    Note over Backend: Multer parses multipart file into memory
    Backend->>Cloudinary: upload_stream (File Buffer)
    Cloudinary-->>Backend: Upload Result (secure_url, public_id)
    Backend->>Backend: (Optional) Save secure_url to MongoDB
    Backend-->>Mobile: Response 200 OK (image url)
    Mobile->>Mobile: Render image using expo-image
```

---

## 1단계: Cloudinary 공식 사이트 설정

Cloudinary 계정을 생성하고 업로드를 위한 인증 정보를 획득합니다.

1. **Cloudinary 회원가입 및 로그인**
   - [Cloudinary 공식 사이트(https://cloudinary.com)](https://cloudinary.com)에서 회원가입 및 로그인을 진행합니다.
2. **대시보드 인증 정보 확인**
   - 로그인 후 대시보드(Dashboard) 메인 화면에서 다음 세 가지 핵심 인증 정보를 확인하고 복사해 둡니다.
     - **Cloud Name** (클라우드 식별 이름)
     - **API Key** (공개 키)
     - **API Secret** (보안 비밀번호 - 절대 노출 금지)

---

## 2단계: Backend (Express.js) 설정 및 구현

백엔드 서버(`Desktop/webMobile-twitter-adv/backend`)에서 멀티파트 폼 데이터를 파싱하고, Cloudinary API를 호출하여 이미지를 업로드하는 API를 구축합니다.

### 1. SDK 및 관련 패키지 설치

백엔드 폴더 경로에서 멀티파트 파서인 `multer`와 공식 `cloudinary` SDK를 설치합니다.

```bash
npm install cloudinary multer
```

### 2. 환경 변수(`.env`) 설정

`backend/.env` 파일에 복사해 둔 Cloudinary 인증 정보를 추가합니다.

```env
# backend/.env
# Cloudinary Credentials
CLOUDINARY_CLOUD_NAME=your_cloud_name_here
CLOUDINARY_API_KEY=your_api_key_here
CLOUDINARY_API_SECRET=your_api_secret_here
```

### 3. Cloudinary 및 Multer 미들웨어 설정

#### (1) Cloudinary 초기화 설정 (`backend/src/config/cloudinary.js`)

```javascript
import { v2 as cloudinary } from "cloudinary";
import dotenv from "dotenv";

dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export default cloudinary;
```

#### (2) Multer 메모리 스토리지 및 업로드 API 라우트 구현 (`backend/src/routes/upload.js`)

파일을 디스크에 저장하지 않고 버퍼(Buffer) 형태로 메모리에 상주시킨 뒤, 곧바로 Cloudinary 업로드 스트림으로 전송하여 서버의 불필요한 디스크 용량 점유를 방지합니다.

```javascript
import express from "express";
import multer from "multer";
import cloudinary from "../config/cloudinary.js";

const router = express.Router();

// 임시 디스크 쓰기를 막기 위해 메모리 스토리지 설정
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 파일 크기 제한 (예: 5MB)
});

// 이미지 단건 업로드 API 엔드포인트
router.post("/image", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res
        .status(400)
        .json({ success: false, message: "업로드할 파일이 없습니다." });
    }

    // Cloudinary 업로드 스트림 생성 및 전송
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "twitter_adv_uploads", // Cloudinary 내 저장될 폴더명 지정
        resource_type: "image",
      },
      (error, result) => {
        if (error) {
          console.error("Cloudinary 업로드 스트림 오류:", error);
          return res.status(500).json({ success: false, error: error.message });
        }

        // 업로드 성공 시 secure_url 반환
        return res.status(200).json({
          success: true,
          url: result.secure_url,
          public_id: result.public_id,
        });
      },
    );

    // 버퍼 데이터를 스트림 끝에 전송하여 업로드 시작
    uploadStream.end(req.file.buffer);
  } catch (err) {
    console.error("서버 내부 업로드 에러:", err);
    res
      .status(500)
      .json({
        success: false,
        message: "서버 오류로 인해 업로드에 실패했습니다.",
      });
  }
});

export default router;
```

---

## 3단계: Mobile (Expo / React Native) 설정 및 구현

모바일 앱(`Desktop/webMobile-twitter-adv/mobile`)에서 단말기의 갤러리를 호출하여 사진을 선택하고, Multipart `FormData` 형식으로 백엔드 API에 업로드합니다.

### 1. 패키지 설치

이미지 피커 라이브러리를 설치합니다.

```bash
npx expo install expo-image-picker
```

### 2. `app.json` 카메라 권한 설정

iOS 및 Android 빌드 시 단말기 갤러리 및 카메라 접근 권한을 획득할 수 있도록 `mobile/app.json`의 플러그인에 `expo-image-picker` 속성을 추가하고 시스템 메시지를 정의합니다.

```json
{
  "expo": {
    "name": "twitter-adv-mobile",
    "slug": "twitter-adv-mobile",
    "plugins": [
      [
        "expo-image-picker",
        {
          "photosPermission": "프로필 이미지를 설정하기 위해 사진 라이브러리에 접근합니다.",
          "cameraPermission": "프로필 이미지를 직접 촬영하기 위해 카메라에 접근합니다."
        }
      ]
    ]
  }
}
```

### 3. 이미지 선택 및 업로드 예시 코드 작성

선택된 이미지의 로컬 URI를 획득하여 `FormData`를 구성한 뒤 백엔드 업로드 라우터로 전송합니다.

> ⚠️ **중요 팁**: `FormData` 전송 시, fetch API 헤더에 `'Content-Type': 'multipart/form-data'`를 **수동으로 지정하지 않아야** 합니다. 직접 설정하면 바운더리(Boundary) 경계 문자가 유실되어 백엔드 Multer 파서가 파일을 읽지 못하는 치명적인 에러가 발생합니다. `Content-Type`은 생략하여 브라우저/네이티브 엔진이 자동 감지하도록 하세요.

```javascript
import React, { useState } from "react";
import {
  View,
  Image,
  Button,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import * as ImagePicker from "expo-image-picker";

export default function ImageUploadScreen() {
  const [selectedImage, setSelectedImage] = useState(null);
  const [uploading, setUploading] = useState(false);

  // 1. 갤러리에서 이미지 선택 기능
  const pickImage = async () => {
    // 미디어 라이브러리 접근 권한 확인
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("권한 거부", "갤러리 접근 권한 허용이 필요합니다.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true, // 이미지 크롭 및 회전 편집 허용
      aspect: [1, 1], // 프로필용 1:1 비율 제한
      quality: 0.8, // 압축률을 조절하여 대역폭 절약
    });

    if (!result.canceled) {
      setSelectedImage(result.assets[0].uri);
    }
  };

  // 2. 이미지를 백엔드로 업로드하는 기능
  const uploadImage = async () => {
    if (!selectedImage) {
      Alert.alert("선택된 이미지 없음", "먼저 이미지를 선택해 주세요.");
      return;
    }

    setUploading(true);

    try {
      const filename = selectedImage.split("/").pop();
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : `image/jpeg`;

      // 멀티파트 폼 데이터 생성
      const formData = new FormData();
      formData.append("image", {
        uri: selectedImage,
        name: filename,
        type: type,
      });

      // API 전송 요청
      const response = await fetch("ip_address/api/upload/image", {
        method: "POST",
        body: formData,
        headers: {
          Accept: "application/json",
          // ⚠️ 중요: 'Content-Type' 헤더를 직접 선언하지 마세요!
        },
      });

      const resJson = await response.json();

      if (resJson.success) {
        Alert.alert(
          "업로드 완료",
          "이미지가 성공적으로 클라우드에 업로드되었습니다!",
        );
        console.log("업로드된 이미지 URL:", resJson.url);
      } else {
        throw new Error(resJson.message || "업로드 실패");
      }
    } catch (error) {
      console.error("업로드 중 예외 발생:", error);
      Alert.alert("에러", "이미지 업로드에 실패했습니다.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={styles.container}>
      {selectedImage && (
        <Image source={{ uri: selectedImage }} style={styles.image} />
      )}

      <Button title="갤러리에서 이미지 고르기" onPress={pickImage} />

      {selectedImage && !uploading && (
        <Button title="서버로 업로드하기" onPress={uploadImage} color="green" />
      )}

      {uploading && (
        <ActivityIndicator
          size="large"
          color="#0000ff"
          style={{ marginTop: 10 }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  image: {
    width: 200,
    height: 200,
    borderRadius: 100,
    marginBottom: 20,
  },
});
```

---

## 4단계: 정상 동작 확인 체크리스트

1. [ ] Cloudinary 대시보드에서 `Cloud Name`, `API Key`, `API Secret`이 백엔드 `.env`에 누락 없이 매핑되어 있는가?
2. [ ] 포스트맨(Postman)으로 로컬 백엔드 주소(`/api/upload/image`)에 form-data 형식을 이용해 임의의 이미지를 첨부하여 요청 시, 정상적으로 JSON 형태의 `secure_url` 주소가 반환되는가?
3. [ ] 반환된 `secure_url`을 브라우저에 입력했을 때 이미지가 잘 로드되는가?
4. [ ] 모바일(Expo) 단말기에서 권한 획득 팝업이 뜨고, 갤러리 선택 및 서버 전송 후 성공 메시지가 표시되는가?
5. [ ] 파일 전송 시 `MulterError: Unexpected field` 또는 `undefined` 관련 오류가 난다면 모바일 코드에서 FormData에 파일 객체를 붙일 때 필드명(`image`)을 백엔드의 `upload.single('image')`와 일치시켰는지 확인했는가?
