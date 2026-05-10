# 배포: Vercel(웹) + 무료 업로드 서버

흐름도·환경 변수 표는 [SETUP_GUIDE.md](./SETUP_GUIDE.md)를 함께 보세요.

## 1) Vercel — 프론트만

1. [Vercel](https://vercel.com)에서 GitHub 저장소 **Import**.
2. **Build Command:** `npm run build`  
   **Output Directory:** `dist`  
   (저장소 루트의 `vercel.json`과 맞추면 됩니다.)
3. **Environment Variables** (Production / Preview 원하는 대로):
   - `VITE_UPLOAD_API` = 업로드 서버 공개 URL  
     - 예: `https://fourcut-upload.fly.dev`  
     - 끝에 `/` 붙이지 않습니다.
4. 변수 추가·수정 후 **Redeploy** 해야 빌드에 반영됩니다.

## 2) 업로드 서버 — 무료로 쓰기 좋은 선택

| 서비스 | 왜 추천 |
|--------|---------|
| **[Fly.io](https://fly.io/docs/)** | 소액 무료 크레딧으로 VM 실행 가능. **Volume**을 붙이면 재시작 후에도 `uploads/` 유지. 이 레포는 **Dockerfile + fly.toml** 로 바로 배포 가능. |
| **[Oracle Cloud Always Free](https://www.oracle.com/cloud/free/)** | ARM VM이 무료로 오래 가는 편. 초기 셋업만 조금 김. |

**Render 무료 웹 서비스**는 디스크가 **비영구**라 업로드 보관용으로는 비추천입니다.

## 3) 업로드 서버 환경 변수

로컬은 `.env.example` 참고. 배포 시 서버에 다음을 설정하세요.

| 변수 | 설명 |
|------|------|
| `PUBLIC_BASE_URL` | QR·응답 JSON에 붙는 공개 URL (스킴+호스트, 경로 없음). **반드시** 사용자가 브라우저로 열 수 있는 주소. 예: `https://fourcut-upload.fly.dev` |
| `UPLOAD_PORT` | 컨테이너가 듣는 포트. Docker/Fly에서 **3001** (기본값). |
| `UPLOAD_TTL_HOURS` | 파일 보관 시간(기본 **24**). 지난 파일은 주기적으로 삭제. |
| `UPLOAD_DIR` | 업로드 디렉터리. Fly 볼륨 사용 시 **`/data/uploads`** (`fly.toml`과 동일). |
| `UPLOAD_CLEANUP_INTERVAL_MS` | (선택) 만료 파일 스캔 주기(ms). 기본 15분. |

HTTPS는 Fly가 인증서를 붙여 주므로 `PUBLIC_BASE_URL`도 `https://` 로 맞춥니다.

## 4) 배포 후 확인

1. `GET {PUBLIC_BASE_URL}/healthz` → 응답 `ok`.
2. Vercel 배포 URL에서 촬영 → QR/링크가 `PUBLIC_BASE_URL` 호스트로 나오는지 확인.
3. 24시간(또는 `UPLOAD_TTL_HOURS`) 후 파일이 삭제되는지 로그로 확인 (`fly logs`).

---

## 5) Fly.io 배포 절차 (이 레포 기준)

사전 준비: [Fly CLI](https://fly.io/docs/hands-on/install-flyctl/) 설치 후 `fly auth login`.

1. **`fly.toml`의 `app` 이름**  
   `fourcut-upload` 는 예시입니다. 이미 사용 중이면 `my-fourcut-upload` 처럼 **고유 이름**으로 바꾼 뒤 진행하세요.

2. **`primary_region` / 볼륨**  
   `fly.toml`의 `primary_region`(예: `nrt` 도쿄)과 **볼륨 리전이 같아야** 합니다.

3. **앱 생성 (처음 한 번)**  
   ```bash
   fly launch --no-deploy
   ```  
   - Dockerfile 사용: 저장소 루트에 `Dockerfile`이 있으면 감지됩니다.  
   - 아직 볼륨이 없으면 배포는 다음 단계 후에 합니다.

4. **볼륨 만들기 (영구 디스크)**  
   `fly.toml`의 `[[mounts]]` 의 `source` 이름과 맞춥니다 (`upload_data`).  
   ```bash
   fly volumes create upload_data --region nrt --size 1
   ```  
   `nrt` 대신 본인 `fly.toml`의 `primary_region` 값을 쓰세요. 크기(GB)는 요금·정책에 맞게 조정.

5. **공개 URL 비밀값**  
   배포가 끝난 뒤 실제 앱 URL이 정해지면(또는 커스텀 도메인):  
   ```bash
   fly secrets set PUBLIC_BASE_URL=https://<앱이름>.fly.dev
   ```  
   커스텀 도메인이면 그 `https://` 주소로 넣습니다.

6. **배포**  
   ```bash
   fly deploy
   ```

7. **Vercel**  
   `VITE_UPLOAD_API` = 위 `PUBLIC_BASE_URL` 과 **동일한 원점** (예: `https://<앱이름>.fly.dev`).

### 로컬에서 Docker만 검증할 때

```bash
docker build -t fourcut-upload .
docker run --rm -p 3001:3001 \
  -e PUBLIC_BASE_URL=http://localhost:3001 \
  -e UPLOAD_DIR=/data/uploads \
  fourcut-upload
```

볼륨 없이 테스트하려면 `UPLOAD_DIR` 를 생략하면 컨테이너 내부 기본 경로( 이미지 내 `/data/uploads` )를 쓰지만, **재시작 시 파일은 사라집니다.**

### 파일 구성 요약

| 파일 | 역할 |
|------|------|
| `Dockerfile` | `server/upload.mjs` 만 실행하는 경량 이미지 |
| `.dockerignore` | 프론트 소스 제외로 빌드 속도·용량 절약 |
| `fly.toml` | 포트 3001, 볼륨 `/data/uploads`, TTL 환경 변수 |

자세한 옵션은 [Fly Node/Express 가이드](https://fly.io/docs/js/express/)를 참고하세요.
