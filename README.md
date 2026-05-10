# 네컷 부스 (4cut)

브라우저에서 동작하는 **인생네컷 스타일 네컷 촬영 PWA**입니다. 촬영 전 인원 수를 고르면 컷마다 추천 포즈 가이드가 바뀌고, 네 장을 찍은 뒤 한 장으로 합성해 **PNG 저장**, **Web Share**, **업로드 후 QR로 링크 공유**를 할 수 있습니다.

## 구현된 기능

| 영역 | 내용 |
|------|------|
| 인원 선택 | 1~4명 버튼 선택(자동 얼굴 인식 없음) |
| 포즈 가이드 | 인원별 `public/poses/` SVG가 4컷에 매핑. 안내 화면에 4칸 표시, 촬영 중에는 현재 컷 포즈만 비디오 위 반투명 오버레이 |
| 촬영 | 전면 카메라, 미리보기 좌우 반전, 컷당 3→2→1 카운트다운 후 자동 촬영(총 4컷) |
| 합성 | 세로 4슬롯(슬롯 비율 3:4), 크림색 배경, 슬롯 테두리, `image/jpeg` 캡처를 PNG 한 장으로 내보냄 |
| 공유 | 업로드 API에 PNG 전송 → 응답 URL로 QR 생성, 링크 열기, 로컬 PNG 다운로드, 지원 기기에서 시스템 공유 시트 |
| PWA | `vite-plugin-pwa`로 매니페스트·서비스 워커 생성, 설치 가능한 형태로 빌드 |
| 키오스크 | 헤더의 **전체화면** 버튼(사용자 제스처 후 `requestFullscreen`) |

## 사용자 흐름

1. **인원 선택** — 함께 찍을 인원(1~4명) 선택  
2. **포즈 안내** — 선택한 인원에 맞는 추천 포즈가 4칸에 표시 → **촬영 시작**  
3. **촬영** — 컷마다 카운트다운 후 촬영(취소 시 안내 화면으로)  
4. **미리보기** — 합성 결과 확인 → **다시 찍기** 또는 **완성 · QR 받기**  
5. **저장·공유** — 업로드(환경 설정 시)로 QR·링크, PNG 저장, 공유 시트, **처음으로**

## 기술 스택

- **프론트:** React 19, TypeScript, Vite 8, `vite-plugin-pwa`, `qrcode`  
- **촬영·합성:** `getUserMedia`, `canvas`  
- **업로드(개발용):** Node.js, Express 5, multer, CORS — 파일은 저장소 루트의 `uploads/`에 저장 후 정적으로 제공

## 사전 요구 사항

- **Node.js** 20 권장(프로젝트가 `ESM`·최신 도구 체인 사용)  
- **HTTPS** 또는 **localhost** — 카메라 권한은 보통 보안 컨텍스트에서만 동작합니다.  
- QR로 **휴대폰에서 이미지 URL을 열려면** 업로드 서버가 폰이 도달 가능한 주소(LAN IP 또는 공인 도메인)여야 합니다.

## 배포

- **프론트:** Vercel 등 정적 호스팅 — [DEPLOY.md](./DEPLOY.md)  
- **흐름도·환경 변수 표:** [SETUP_GUIDE.md](./SETUP_GUIDE.md)  
- **업로드 API:** Fly.io + Docker(`Dockerfile`, `fly.toml`) 또는 자체 VPS

## 설치

```bash
git clone <저장소 URL>
cd 4cut
npm install
```

## npm 스크립트

| 명령 | 설명 |
|------|------|
| `npm run dev` | Vite 개발 서버 + 업로드 서버(`server/upload.mjs`) 동시 실행 |
| `npm run dev:web` | Vite만 실행(QR 업로드 없이 UI만 볼 때) |
| `npm run start:upload` | 업로드 API만 실행(Fly/Docker `CMD`와 동일 진입점) |
| `npm run build` | TypeScript 검사 후 프로덕션 번들 + PWA 자산 생성 |
| `npm run preview` | 빌드 결과 로컬 미리보기 |
| `npm run lint` | ESLint |

## 환경 변수

값은 [`.env.example`](./.env.example)을 참고해, 로컬에는 보통 다음을 둡니다.

### 프론트 (Vite)

| 변수 | 설명 |
|------|------|
| `VITE_UPLOAD_API` | 업로드 API 베이스 URL(끝에 `/` 없음). 예: `http://localhost:3001` 또는 `http://192.168.0.10:3001` |

개발 편의를 위해 **`/.env.development`** 에 `VITE_UPLOAD_API`를 두면 `npm run dev` 시 자동 반영됩니다.

### 업로드 서버 (`server/upload.mjs`)

| 변수 | 기본값 | 설명 |
|------|--------|------|
| `PUBLIC_BASE_URL` | `http://localhost:3001` | 응답 JSON의 `url`에 쓰이는 **공개 호스트**. QR로 폰에서 열리게 하려면 PC의 LAN IP 등 실제 접속 가능한 값으로 설정 |
| `UPLOAD_PORT` | `3001` | 업로드 서버 포트 |

서버는 **`POST /upload`** 하나로 처리합니다(`multipart`).

- 필드 **`image`**: PNG/JPEG(사진)
- 필드 **`video`**: WebM/MP4 등(영상)

둘 중 **한 필드만** 보냅니다. 파일은 `GET /files/<파일명>`으로 제공합니다. 요청당 최대 용량은 영상 기준 **약 180MB**입니다. (호환용 **`POST /upload-video`** + 필드 `video`도 동작합니다.)

### 모바일에서 QR 테스트할 때

1. PC와 폰이 같은 Wi-Fi에 있도록 합니다.  
2. PC의 LAN IP를 확인합니다(예: macOS `시스템 설정` → 네트워크).  
3. 업로드 서버를 재시작하기 **전에** `PUBLIC_BASE_URL=http://<LAN-IP>:3001` 로 설정합니다.  
4. 프론트 `.env.development`의 `VITE_UPLOAD_API`도 `http://<LAN-IP>:3001` 로 맞춘 뒤 `npm run dev`를 다시 실행합니다.  
5. 폰 브라우저에서는 `http://<LAN-IP>:5173` 등으로 앱에 접속합니다(Vite 기본 포트는 환경에 따라 다를 수 있음).

`localhost`로만 올리면 QR의 링크는 폰에서 열리지 않습니다.

## 프로젝트 구조(요약)

```text
src/
  App.tsx                 # 단계 상태(pick → guide → shoot → review → share)
  components/             # UI 조각
  config/layouts.ts       # 스트립 캔버스 크기·슬롯 좌표
  config/poses.ts         # 인원 수 → 포즈 SVG 경로·라벨
  lib/compositeStrip.ts   # 4장 data URL → PNG Blob 합성
  hooks/useObjectUrl.ts   # 미리보기용 Object URL
public/
  poses/                  # 포즈 SVG 에셋
  pwa-icon.svg            # PWA 아이콘(매니페스트)
server/
  upload.mjs              # 개발·소규모 배포용 업로드 서버
uploads/                  # 업로드 저장(`.gitignore`, 생성됨)
```

## 커스터마이즈 포인트

- **포즈:** `public/poses/p-{인원}-{슬롯인덱스}.svg` 형식 유지 후 [`src/config/poses.ts`](./src/config/poses.ts)의 라벨·경로 조정  
- **합성 레이아웃:** [`src/config/layouts.ts`](./src/config/layouts.ts)의 `STRIP.width`, `padding`, `gap`과 `getSlots()` 비율  
- **테마:** [`src/index.css`](./src/index.css), [`src/App.css`](./src/App.css)의 CSS 변수

## 프로덕션 배포 시 참고

**Vercel(웹) + Fly.io(업로드)** 절차·환경 변수는 [DEPLOY.md](./DEPLOY.md), **흐름도·설정 표**는 [SETUP_GUIDE.md](./SETUP_GUIDE.md)를 보세요. 업로드 서버는 `UPLOAD_TTL_HOURS`(기본 24) 후 파일을 지웁니다.

트래픽이 많으면 용량·보안·남용 방지를 위해 **객체 스토리지(S3, R2 등) + 서명 URL**로 바꾸는 것을 권장합니다. 프론트는 `VITE_UPLOAD_API`만 맞추면 동일한 계약(`POST /upload` → `{ url }`)을 유지할 수 있습니다.

---

## 계획 대비: 빠지거나 단순화된 부분

아래는 초기 기획(인생네컷형 웹/PWA)과 비교했을 때 **아직 없거나 약한** 부분입니다. 필요하면 이어서 구현하면 됩니다.

| 항목 | 상태 |
|------|------|
| **장식 프레임 PNG**(테두리·스티커 프레임 합성) | 미구현. 합성은 배경색 + 슬롯 얇은 테두리만 사용 |
| **카메라로 자동 인원 인식** | 의도적으로 제외. 버튼으로만 인원 선택 |
| **컷 수 변경**(2컷·6컷 등) | 고정 4컷 |
| **슬롯별 재촬영**(한 컷만 다시 찍기) | 미지원. **다시 찍기**는 4컷 전체 재촬영 |
| **카운트다운·촬영 간격 설정** | 코드 상수(약 900ms 등). UI 옵션 없음 |
| **촬영 중 포즈 가이드 끄기** | 토글 없음(항상 반투명 표시) |
| **업로드 파일 만료·삭제** | `server/upload.mjs`: `UPLOAD_TTL_HOURS`(기본 24h) 후 자동 삭제. **배포:** [DEPLOY.md](./DEPLOY.md) |
| **rate limit·인증** | 미구현. 공개 URL이면 남용 방지용 토큰 등을 운영에서 검토 |
| **인쇄(프린터)** | 미구현 |
| **계정·결제** | 미구현 |

이 README는 저장소 루트의 단일 진입 문서로 유지하는 것을 권장합니다. Vite 기본 템플릿 설명은 **이 프로젝트와 무관**하므로 제거했습니다.
