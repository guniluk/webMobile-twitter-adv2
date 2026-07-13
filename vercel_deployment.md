# Express 백엔드 Vercel 배포 가이드

이 가이드는 Node.js / Express 백엔드를 Vercel Serverless Functions로 성공적으로 배포하기 위한 전체 단계와 코드 보완 사항을 설명합니다.

---

## 1. 사전 요구사항
* [Vercel 계정](https://vercel.com/) 가입 및 GitHub 계정 연동
* [MongoDB Atlas](https://cloud.mongodb.com/) 클러스터 및 데이터베이스 연결 주소 (`MONGO_URI`)
* 프로젝트에 필요한 외부 서비스 키 (Clerk, Cloudinary, Arcjet 등)

---

## 2. 백엔드 코드 수정 및 최적화 (서버리스 환경 대응)

Vercel은 전통적인 서버 구조와 달리 요청이 들어올 때 실행되고 끝나면 잠드는 **서버리스 함수(Serverless Functions)**로 Express 앱을 구동합니다. 따라서 서버리스 환경에 맞추어 코드가 보완되어야 합니다.

### 2.1 MongoDB 연결 캐싱 설정 (`dbConnect.js`)
서버리스 함수는 컨테이너가 계속 재사용될 수 있으므로, 매 요청마다 새로운 DB 커넥션을 맺으면 오버헤드가 발생하거나 커넥션 한계를 초과할 수 있습니다. 이미 연결된 커넥션이 있다면 재사용하도록 캐싱을 추가합니다.

* **수정 위치**: `backend/src/config/dbConnect.js`
* **보완 코드**:
  ```javascript
  import mongoose from 'mongoose';
  import ENV from './env.js';

  // 연결 객체를 전역 변수에 저장하여 캐싱
  let cachedConnection = null;

  const dbConnect = async () => {
    if (cachedConnection) {
      console.log('Using cached database connection');
      return cachedConnection;
    }

    try {
      const conn = await mongoose.connect(ENV.MONGO_URI);
      cachedConnection = conn;
      console.log(`Database connected: ${conn.connection.host}`);
      return conn;
    } catch (error) {
      console.error("Database connection failed:", error.message);
      throw error; // 에러를 상위 함수로 전달
    }
  };

  export default dbConnect;
  ```

### 2.2 Express 구동 방식 수정 (`server.js`)
* Vercel 프로덕션 환경에서는 `app.listen()`을 호출하여 포트를 직접 열지 않습니다. Vercel이 Express 앱 객체(`app`)를 가져가서 직접 라우팅 처리를 수행합니다.
* 데이터베이스 연결이 실패했을 때 프로세스를 강제 종료(`process.exit(1)`)하게 되면, Vercel 서버리스 인스턴스가 비정상 종료 상태가 되어 배포 실패 또는 무한 재시작 루프에 빠질 수 있습니다.

* **수정 위치**: `backend/src/server.js`
* **보완 코드 (하단 부분)**:
  ```javascript
  const startServer = async () => {
    try {
      await dbConnect();

      // 로컬 개발 환경(development)일 때만 수동으로 포트를 엽니다.
      if (ENV.NODE_ENV !== "production") {
        app.listen(ENV.PORT, () => {
          console.log(`Server is running on port ${ENV.PORT}`);
        });
      }
    } catch (error) {
      console.error("Failed to start server / connect to database:", error);
      // 로컬 환경일 때만 프로세스를 종료하고, 프로덕션(Vercel)에서는 종료하지 않고 인스턴스를 유지합니다.
      if (ENV.NODE_ENV !== "production") {
        process.exit(1);
      }
    }
  };

  startServer();

  // Vercel 핸들러가 Express 인스턴스를 바인딩할 수 있도록 export합니다.
  export default app;
  ```

### 2.3 Vercel 설정 파일 추가 (`vercel.json`)
Vercel에 이 프로젝트가 서버리스 웹 앱이며 모든 API 요청을 `src/server.js`로 전달(rewrite)해야 함을 알려주는 설정 파일이 백엔드 루트 디렉토리에 필요합니다.

* **파일 위치**: `backend/vercel.json`
* **설정 내용**:
  ```json
  {
    "version": 2,
    "rewrites": [
      {
        "source": "/(.*)",
        "destination": "src/server.js"
      }
    ]
  }
  ```

---

## 3. MongoDB Atlas IP 화이트리스트 설정 (핵심 해결책)

Vercel의 서버리스 서버들은 고정 IP가 아니라 유동적으로 변하는 동적 IP 대역을 사용합니다. 따라서 MongoDB Atlas에 Vercel의 IP가 차단되지 않도록 **모든 IP에서의 접근을 허용**해주어야 합니다.

1. [MongoDB Atlas](https://cloud.mongodb.com/) 대시보드 로그인
2. 좌측 메뉴의 **Security** ➔ **Network Access** 클릭
3. 우측 상단의 **`+ Add IP Address`** 클릭
4. **Access List Entry**에 `0.0.0.0/0` 입력 (또는 **`Allow Access from Anywhere`** 클릭)
5. **`Confirm`**을 눌러 저장 (설정이 반영되는 데 1~2분 정도 소요됩니다.)

---

## 4. Vercel 사이트를 통한 배포 방법

### 방법 A: GitHub 연동 배포 (권장 - 자동 배포 지원)
1. 코드를 GitHub 리포지토리에 푸시합니다.
2. [Vercel Dashboard](https://vercel.com/dashboard)에 접속하여 **`Add New...`** ➔ **`Project`**를 선택합니다.
3. 내 GitHub 리포지토리 목록에서 해당 리포지토리를 선택하고 **`Import`**를 클릭합니다.
4. **Configure Project** 설정 화면에서 아래 항목을 설정합니다:
   * **Root Directory**: 전체 프로젝트 루트에서 백엔드 폴더(`backend`)를 선택하여 지정합니다.
   * **Build and Development Settings**: 기본값 그대로 둡니다.
5. **Environment Variables** (환경 변수)를 등록합니다. (5번 항목 참고)
6. **`Deploy`** 버튼을 누르면 배포 프로세스가 진행됩니다.

### 방법 B: Vercel CLI 배포
GitHub 연동 없이 터미널을 통해 즉시 배포할 수 있는 방법입니다.

1. 로컬 컴퓨터에 Vercel CLI 설치:
   ```bash
   npm install -g vercel
   ```
2. 프로젝트의 `backend` 디렉토리로 이동한 후 로그인 및 초기화 실행:
   ```bash
   cd backend
   vercel login
   vercel
   ```
   * *질문들에 답변하며 프로젝트를 설정합니다. (기본값 설정 권장)*
3. 환경 변수를 Vercel 대시보드에 설정합니다. (대시보드로 이동)
4. 프로덕션 배포 진행:
   ```bash
   vercel --prod
   ```

---

## 5. Vercel 환경 변수(Environment Variables) 설정

Vercel 프로젝트 대시보드의 **Settings ➔ Environment Variables** 탭에서 로컬의 `.env` 파일과 동일한 값을 추가해 주어야 배포된 백엔드가 정상 작동합니다.

| 환경 변수명 | 설명 및 예시 |
| :--- | :--- |
| `NODE_ENV` | `production`으로 설정 (Vercel에서는 자동으로 주입되기도 하나 명시해두는 것이 좋습니다.) |
| `PORT` | 포트 번호 (예: `5000` - 로컬용) |
| `MONGO_URI` | MongoDB Atlas 연결 문자열 (계정 비밀번호에 특수문자가 있다면 URL 인코딩 필요) |
| `CLERK_PUBLISHABLE_KEY` | Clerk 인증 퍼블리셔블 키 |
| `CLERK_SECRET_KEY` | Clerk 인증 시크릿 키 |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary 클라우드 이름 |
| `CLOUDINARY_API_KEY` | Cloudinary API 키 |
| `CLOUDINARY_API_SECRET`| Cloudinary API 시크릿 키 |
| `ARCJET_KEY` | Arcjet 보안/성능 관리 API 키 |

> [!WARNING]
> MongoDB 연결 문자열(`MONGO_URI`)에 특수 문자가 들어간 경우(`@`, `:`, `/` 등), 계정 정보 부분의 문자가 인코딩되었는지 다시 확인하세요.
> * 예: 비밀번호가 `my@pass`인 경우 ➔ `my%40pass`로 입력해야 연결 에러가 나지 않습니다.

---

## 6. 모니터링 및 트러블슈팅

배포 후 백엔드가 제대로 작동하는지 확인하려면 Vercel 콘솔의 **Deployment** 페이지에서 실시간 런타임 로그를 확인할 수 있습니다.

1. Vercel 프로젝트 대시보드에서 **`Logs`** 탭을 클릭합니다.
2. API 요청이 들어올 때 출력을 확인합니다.
3. 만약 여전히 MongoDB 연결에 실패한다면 다음 사항들을 점검하세요:
   * MongoDB Atlas Network Access에 `0.0.0.0/0`이 정상적으로 등록 및 활성화(Active) 상태인지 확인.
   * `MONGO_URI` 변수 값에 오타나 누락된 문자가 없는지 확인.
   * MongoDB 클러스터 계정 정보(아이디/비밀번호)가 정확한지 확인.
