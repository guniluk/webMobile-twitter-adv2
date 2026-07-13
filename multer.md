# Multer와 Cloudinary를 이용한 파일 업로드/다운로드 가이드

이 문서는 Node.js 백엔드에서 **Multer**와 **Cloudinary**를 사용하여 이미지를 업로드하고 삭제하는 프로세스, 그리고 **Web Frontend(React/Vite)**와 **Mobile Frontend(Expo/React Native)**에서 백엔드 API로 파일을 전송하는 방식을 단계별로 상세히 정리한 문서입니다.

---

## 📌 전체 아키텍처 및 데이터 흐름

```mermaid
sequenceDiagram
    autonumber
    actor User as 사용자
    participant Front as Web (React) / Mobile (Expo)
    participant Back as Backend (Express + Multer)
    participant Cloud as Cloudinary Storage
    participant DB as MongoDB

    User->>Front: 파일(이미지) 선택
    Note over Front: FormData 객체 생성<br/>(파일 버퍼 또는 URI 첨부)
    Front->>Back: POST /api/posts (multipart/form-data)
    Note over Back: Multer 미들웨어가 파일 파싱 후<br/>req.file (Memory Buffer)에 저장
    Back->>Cloud: Cloudinary에 Base64 변환 이미지 업로드
    Cloud-->>Back: 업로드 성공 (secure_url & public_id 반환)
    Back->>DB: MongoDB에 secure_url 저장
    DB-->>Back: 저장 완료
    Back-->>Front: 응답 반환 (201 Created)
    Front->>User: 화면에 이미지 표시
```

---

## 1. ⚙️ 백엔드 (Backend - Express)에서 해야 할 일

백엔드에서는 `multipart/form-data` 요청을 파싱하기 위해 **Multer** 미들웨어를 설정하고, 파싱된 파일 버퍼 데이터를 **Cloudinary** 스토리지로 업로드합니다.

### 1단계: Multer 미들웨어 설정 (`upload.middleware.js`)
파일을 디스크에 저장하지 않고 바로 Cloudinary에 보내기 위해 메모리 저장소(`multer.memoryStorage()`)를 사용합니다.

```javascript
import multer from "multer";

// 1. 메모리 저장소 설정 (서버 메모리에 임시 Buffer로 저장)
const storage = multer.memoryStorage();

// 2. 파일 필터링 (이미지만 업로드 허용)
const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith("image/")) {
    cb(null, true);
  } else {
    cb(new Error("이미지 파일만 업로드할 수 있습니다."), false);
  }
};

// 3. Multer 인스턴스 생성 및 옵션 제한 설정 (예: 5MB 용량 제한)
const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

export default upload;
```

### 2단계: Cloudinary 설정 (`config/cloudinary.js`)
Cloudinary SDK를 연동하여 환경 변수에 설정된 키값들을 초기화합니다.

```javascript
import { v2 as cloudinary } from "cloudinary";
import env from "./env.js"; // 환경 변수 파일

cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
});

export default cloudinary;
```

### 3단계: 라우트에 Multer 미들웨어 적용 (`routes/post.route.js`)
파일이 들어오는 엔드포인트에 `upload.single("키_이름")` 또는 `upload.array("키_이름")` 미들웨어를 끼워 넣습니다.

```javascript
import express from "express";
import upload from "../middleware/upload.middleware.js";
import { createPost } from "../controllers/post.controller.js";
import { protectRoute } from "../middleware/auth.middleware.js";

const router = express.Router();

// 'image' 필드로 전송된 단일 파일을 파싱함
router.post("/", protectRoute, upload.single("image"), createPost);

export default router;
```

### 4단계: 컨트롤러에서 Cloudinary에 업로드 및 DB 저장 (`controllers/post.controller.js`)
`req.file`에 임시 저장된 버퍼 데이터를 base64 Data URI 포맷으로 가공하여 Cloudinary에 업로드합니다.

```javascript
import asyncHandler from "express-async-handler";
import cloudinary from "../config/cloudinary.js";
import Post from "../models/post.model.js";

export const createPost = asyncHandler(async (req, res) => {
  const { content } = req.body;
  const imageFile = req.file; // Multer를 통해 파싱된 파일 객체

  let imageUrl = "";

  if (imageFile) {
    try {
      // 1. 메모리 버퍼를 Base64 포맷 스트링으로 변환
      const base64Image = `data:${imageFile.mimetype};base64,${imageFile.buffer.toString("base64")}`;
      
      // 2. Cloudinary 업로드 호출
      const uploadResult = await cloudinary.uploader.upload(base64Image, {
        folder: "twitter-posts", // Cloudinary 내 저장 폴더 지정
        resource_type: "image",
        transformation: [
          { width: 800, height: 600, crop: "limit" }, // 크기 조정 옵션
          { quality: "auto" }, // 자동 화질 최적화
          { format: "auto" }  // WebP 등 최적 포맷 변환
        ],
      });
      
      // 3. 업로드 완료 후 생성된 secure_url 확보
      imageUrl = uploadResult.secure_url;
    } catch (error) {
      console.error("Cloudinary 업로드 실패:", error);
      return res.status(400).json({ message: "이미지 업로드에 실패했습니다." });
    }
  }

  // 4. DB에 이미지 URL과 콘텐츠를 함께 저장
  const newPost = await Post.create({
    content: content || "",
    image: imageUrl, // 이미지 URL 저장
    user: req.user._id // 로그인된 사용자 ID
  });

  res.status(201).json({ post: newPost });
});
```

### 5단계: Cloudinary에 업로드된 파일 삭제 (참고)
게시글 삭제 등의 이벤트 시 DB에서 URL을 지울 뿐만 아니라 Cloudinary에서도 파일을 지워 용량을 확보합니다.

```javascript
export const deletePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.postId);
  
  if (post.image) {
    try {
      // URL에서 public_id를 추출해 제거
      // 예시 URL: https://res.cloudinary.com/demo/image/upload/v1570975202/twitter-posts/sample_id.jpg
      const imageId = post.image.split("/").pop().split(".")[0];
      
      // 만약 폴더 경로까지 지정된 경우 (예: twitter-posts/sample_id)
      const folderName = "twitter-posts";
      await cloudinary.uploader.destroy(`${folderName}/${imageId}`);
    } catch (error) {
      console.error("Cloudinary 파일 삭제 실패:", error);
    }
  }
  
  await post.remove();
  res.status(200).json({ message: "게시글이 삭제되었습니다." });
});
```

---

## 2. 🌐 웹 프론트엔드 (React / Vite)에서 해야 할 일

React 브라우저 환경에서는 파일 업로드 양식(`input[type="file"]`)을 관리하고, 브라우저 표준 `FormData` 객체에 파일을 매핑하여 HTTP 전송을 처리합니다.

### 1단계: 파일 선택 및 상태(State) 처리
```jsx
import React, { useState } from "react";

function CreatePost() {
  const [content, setContent] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");

  // 파일 선택 핸들러
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      // 업로드 전 브라우저 미리보기 주소 생성
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // 2단계: FormData 생성
    const formData = new FormData();
    formData.append("content", content);
    if (imageFile) {
      // 백엔드 multer.single("image")의 키 이름과 일치시킬 것
      formData.append("image", imageFile); 
    }

    try {
      // 3단계: API 요청
      const response = await fetch("/api/posts", {
        method: "POST",
        body: formData,
        headers: {
          // 중요: Content-Type: "multipart/form-data" 헤더는 임의로 기재하지 마십시오.
          // 브라우저가 boundary를 누락하지 않고 스스로 자동 생성하게 비워 두는 것이 올바릅니다.
        },
      });

      const data = await response.json();
      if (response.ok) {
        alert("게시글이 업로드되었습니다!");
      }
    } catch (error) {
      console.error("전송 에러:", error);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <textarea value={content} onChange={(e) => setContent(e.target.value)} />
      <input type="file" accept="image/*" onChange={handleFileChange} />
      {previewUrl && <img src={previewUrl} style={{ width: 100 }} alt="미리보기" />}
      <button type="submit">게시하기</button>
    </form>
  );
}
```

---

## 3. 📱 모바일 프론트엔드 (Expo / React Native)에서 해야 할 일

React Native 모바일 환경에서는 브라우저의 파일 DOM이 존재하지 않으므로, **Expo 라이브러리**를 통해 카메라 롤에 접근하여 파일 정보를 획득하고 커스텀 `FormData` 객체를 생성해야 합니다.

### 1단계: Expo Image Picker 라이브러리 설치
터미널에서 아래 라이브러리를 추가합니다.
```bash
npx expo install expo-image-picker
```

### 2단계: 파일 선택, FormData 처리 및 API 전송 코드
```javascript
import React, { useState } from "react";
import { View, Button, Image, TextInput, Alert } from "react-native";
import * as ImagePicker from "expo-image-picker";

export default function CreatePostMobile() {
  const [content, setContent] = useState("");
  const [imageUri, setImageUri] = useState(null);

  // 1. 갤러리에서 이미지 가져오기
  const pickImage = async () => {
    // 권한 요청
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("권한 거부됨", "사진 라이브러리 접근 권한이 필요합니다.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
    }
  };

  // 2. 서버로 파일 업로드 전송
  const uploadPost = async () => {
    const formData = new FormData();
    formData.append("content", content);

    if (imageUri) {
      // 로컬 URI로부터 확장자 및 파일이름 추출
      const filename = imageUri.split("/").pop();
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : `image`;

      // React Native에서는 FormData에 전달되는 파일 객체 형식을 아래 구조로 지켜주어야 함
      formData.append("image", {
        uri: imageUri,
        name: filename,
        type: type,
      });
    }

    try {
      const response = await fetch("http://YOUR_BACKEND_IP:3000/api/posts", {
        method: "POST",
        body: formData,
        headers: {
          // 웹과 마찬가지로 Content-Type은 기재하지 않고, 브라우저/시스템이 boundary를 생성하도록 생략합니다.
        },
      });

      const data = await response.json();
      if (response.ok) {
        Alert.alert("성공", "이미지가 업로드되었습니다!");
      }
    } catch (error) {
      console.error("전송 에러:", error);
      Alert.alert("에러", "전송 과정 중 문제가 발생했습니다.");
    }
  };

  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <TextInput
        placeholder="무슨 일이 일어나고 있나요?"
        value={content}
        onChangeText={setContent}
        style={{ borderWidth: 1, width: "80%", padding: 10, marginBottom: 10 }}
      />
      <Button title="사진 선택하기" onPress={pickImage} />
      {imageUri && <Image source={{ uri: imageUri }} style={{ width: 200, height: 200, margin: 10 }} />}
      <Button title="작성 완료" onPress={uploadPost} />
    </View>
  );
}
```

---

## 💡 요약 및 주요 팁
> [!IMPORTANT]
> 1. **Content-Type 헤더 생략하기**: 클라이언트(웹 및 모바일)에서 `FormData`로 업로드할 때는 헤더 목록에 `'Content-Type': 'multipart/form-data'`를 **수동으로 기입하지 않는 것이 좋습니다**. 수동으로 적게 되면 멀티파트 통신의 필수 구성 요소인 `boundary` 속성이 잘려나가 백엔드 Multer가 수신하지 못하는 버그가 발생합니다.
> 2. **React Native FormData 포맷**: React Native에서 `FormData`에 파일을 추가할 때는 `uri`, `name`, `type`이 들어 있는 **커스텀 객체** 형태로 넘겨야만 전송에 성공합니다.
> 3. **메모리 효율성**: 백엔드에서 디스크가 아닌 `memoryStorage`를 쓰는 경우 대용량 파일 업로드 시 일시적으로 서버 RAM을 많이 사용하게 될 수 있습니다. 필요할 경우 `limits.fileSize`를 엄격하게 제한해 주기 바랍니다.
