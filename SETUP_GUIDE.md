# 흐름도와 설정 총정리

네컷 부스를 **Vercel(웹) + Fly.io(업로드 서버)** 로 쓸 때의 사용자 흐름·데이터 흐름·환경 변수를 한곳에 모았습니다. 배포 절차 상세는 [DEPLOY.md](./DEPLOY.md)를 참고하세요.

---

## 1. 사용자·데이터 흐름도

### 사용자 관점 (앱 화면)

```mermaid
flowchart TD
  A[인원·컷 선택] --> B[포즈 안내]
  B --> C[촬영]
  C --> D[미리보기·프레임 선택]
  D --> E[완성 · QR 받기]
  E --> F[저장 · 공유 화면]
  F --> G1[QR 스캔 / 링크 열기]
  F --> G2[다운로드·공유 시트]
  F --> H[처음으로]
  G1 --> I[다른 기기에서 파일 열기]
  G2 --> J[이 기기에 파일 저장]
```

### 시스템 관점 (업로드 있을 때)

```mermaid
flowchart LR
  subgraph client[사용자 브라우저]
    PWA[Vercel PWA]
  end
  subgraph fly[Fly.io 업로드 서버]
    API["POST /upload"]
    DISK[("볼륨 / 파일")] 
    TTL[주기적 만료 삭제]
  end
  PWA -->|"multipart 사진·영상"| API
  API -->|"디스크 저장"| DISK
  API -->|"JSON url"| PWA
  PWA -->|"QR·링크"| Phone[스마트폰 등]
  Phone -->|"GET /files/…"| DISK
  TTL -->|"UPLOAD_TTL_HOURS 경과"| DISK
```

요약: 브라우저가 **업로드 API**로 파일을 보내고, 서버가 **공개 URL**을 돌려줍니다. 그 URL로 **같은 서버의 정적 경로**에서 파일을 내려받습니다. **24시간(기본)** 이 지난 파일은 서버가 **삭제**합니다.

---

## 2. 어디에 무엇을 설정하나

### A. Vercel (프론트만)

| 항목 | 값 |
|------|-----|
| Framework / Build | `npm run build` → 출력 `dist` (`vercel.json` 참고) |
| 환경 변수 **`VITE_UPLOAD_API`** | 업로드 서버 **공개 HTTPS 원점** (끝에 `/` 없음). 예: `https://fourcut-upload.fly.dev` |
| 배포 후 | 변수 변경 시 **Redeploy** 필요 (Vite는 빌드 시 주입) |

`VITE_UPLOAD_API`가 **비어 있으면**: QR 없이 **이 기기 다운로드·공유 시트**만 사용합니다.

### B. Fly.io (또는 동일 역할의 서버)

| 항목 | 값 |
|------|-----|
| **`PUBLIC_BASE_URL`** | QR·API 응답에 들어가는 공개 URL. **반드시** `https://…` 로 실제 접속 가능한 주소 (`fly secrets set`) |
| **`UPLOAD_PORT`** | 컨테이너 3001 (`Dockerfile`·`fly.toml`과 일치) |
| **`UPLOAD_DIR`** | 볼륨 마운트 경로. 예: `/data/uploads` (`fly.toml` `[env]`·`[[mounts]]`) |
| **`UPLOAD_TTL_HOURS`** | 보관 시간(기본 **24**). 이후 스케줄 삭제 |
| **`UPLOAD_CLEANUP_INTERVAL_MS`** | (선택) 정리 주기. 기본 15분 |

볼륨 이름은 `fly.toml`의 `[[mounts]]` `source`(예: `upload_data`)와 `fly volumes create …` 가 일치해야 합니다.

### C. 로컬 개발

| 파일 / 변수 | 설명 |
|-------------|------|
| [`.env.example`](./.env.example) | 변수 목록 |
| `.env.development` | `VITE_UPLOAD_API`, 로컬이면 `http://localhost:3001` 등 |
| 업로드 서버 | `npm run dev` 또는 `npm run start:upload` |

---

## 3. 체크리스트 (처음 배포)

1. [ ] GitHub에 푸시  
2. [ ] Vercel Import → Build / Output 확인  
3. [ ] Fly `fly launch` → **`fly volumes create`** → **`fly secrets set PUBLIC_BASE_URL`** → **`fly deploy`**  
4. [ ] `GET https://(업로드도메인)/healthz` → `ok`  
5. [ ] Vercel에 **`VITE_UPLOAD_API`** 설정 후 재배포  
6. [ ] 휴대폰으로 Vercel URL 접속 → 촬영 → **QR·다운로드** 확인  

---

## 4. 모바일 UI 참고

- **저장 · 공유** 화면은 가로 폭을 제한하고 **가운데 정렬**, 작은 화면에서는 QR 카드가 **세로 스택**됩니다.  
- **안전 영역**(노치)은 `env(safe-area-inset-*)` 로 패딩을 두었습니다.  
- **터치**: 주요 버튼 **최소 높이 약 48px**.  
- iOS/Android는 **다른 이름으로 저장** API가 없을 수 있어 **빠른 저장·공유 시트** 안내가 표시됩니다.
