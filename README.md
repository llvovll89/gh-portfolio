# 🧑‍💻 gh-portfolio

> **VS Code UI 컨셉의 개인 포트폴리오 웹사이트**
> 개발자 김건호의 프로젝트, 기술 스택, 그리고 개발 감성을 담은 공간입니다.

---

## 🌐 Live Demo

🔗 **배포 주소**
👉 [https://gh-portfolio.kimgeonho.workers.dev/](https://gh-portfolio.kimgeonho.workers.dev/)

---

## ✨ 주요 특징

- 🧩 **VS Code UI 컨셉**
  실제 VS Code를 사용하는 듯한 레이아웃과 인터랙션

- 📁 **사이드바 네비게이션**
  파일 탐색기, 검색, 북마크, 확장, 설정, Git 컨트롤 패널 포함

- 💻 **터미널(CLI) UI**
  커맨드 입력으로 페이지 이동 및 정보 확인

- 🔍 **커맨드 팔레트**
  단축키로 빠르게 페이지 전환 및 명령 실행

- ⌨️ **키보드 단축키 UX**
  키보드 중심의 개발자 친화적인 경험 제공

- 📝 **블로그**
  마크다운 렌더링, 태그 필터, 검색, 정렬, 그룹 뷰 지원

- 💬 **블로그 댓글·조회수**
  Firestore 실시간 구독, 댓글 작성·수정·삭제는 서버 함수(`/api/comments`)에서 비밀번호 검증

- 📊 **GitHub 활동 대시보드**
  서버 프록시(`/api/github`, `/api/contributions`)를 통한 기여 히트맵 및 최근 활동 표시

- 🌐 **다국어 지원 (i18n)**
  i18next 기반 한국어 / 영어 / 일본어 전환 및 프로젝트 설명 번역 지원

- 🎨 **테마 색상 지원**
  다크 테마 기반, 유저가 선택하는 커스텀 테마 적용

---

## 🗂 페이지 구성

| 페이지 | 설명 |
| --- | --- |
| `/` | 메인 홈 |
| `/profile` | 소개, 기술 스택, 학력, 이력 |
| `/projects` | 프로젝트 카드 & 기술 스택 필터 |
| `/projects/:slug` | 공유 가능한 프로젝트 상세 페이지 |
| `/blog` | 마크다운 블로그 (검색·태그·정렬) |
| `/resume` | 이력서 |
| `/contact` | 연락처 & 메시지 전송 |
| `/uses` | 사용 도구 & 장비 |
| `/now` | 지금 하는 일 (경력·최신 프로젝트·최근 글·사이트 변경에서 자동 구성) |
| `/changelog` | 사이트 변경 기록 (merge된 PR을 `/api/github` 로 읽어 월별 타임라인 표시) |

---

## 🛠 기술 스택

| Category | Tech |
| --- | --- |
| Frontend | React 19 (React Compiler), TypeScript |
| Build Tool | Vite 8 (Rolldown) |
| Styling | Tailwind CSS v4 |
| Routing | React Router DOM v7 |
| Backend | Java, Spring Boot, PostgreSQL, Oracle |
| BaaS | Firebase v12 (Firestore), Firestore REST (서버 함수) |
| Serverless | Cloudflare Worker (`worker/` → `api/` 핸들러) |
| Monitoring | Sentry (에러 수집, 지연 로드), web-vitals → GA4 (LCP·INP·CLS) |
| GitHub API | REST/GraphQL 프록시 (`api/github`, `api/contributions`) |
| i18n | i18next, react-i18next |
| Markdown | react-markdown, remark-gfm, react-syntax-highlighter |
| Icons | react-icons |
| Deploy | Cloudflare Workers (`wrangler.jsonc`) |

---

## 📁 프로젝트 구조

```
src/
├── components/       # 공통 컴포넌트 (Aside, Header, Footer, Modal 등)
│   ├── aside/        # 사이드바 (폴더, 검색, 북마크, Git 컨트롤 등)
│   ├── footer/       # CLI 터미널, 탭 패널
│   ├── commandPalette/
│   ├── ghActivity/   # GitHub 활동 대시보드
│   └── ...
├── pages/            # 페이지별 컴포넌트
│   ├── blog/
│   ├── projects/
│   ├── profile/
│   ├── resume/
│   ├── contact/
│   └── uses/
├── context/          # 전역 상태 (GlobalState, KeyboardState)
├── hooks/            # 커스텀 훅
├── http/             # API 모듈
└── utils/            # 유틸리티 함수
```

## 콘텐츠 로딩

블로그 목록은 빌드 시 생성한 메타데이터만 사용합니다. 본문은 글을 열 때, 전문 검색 데이터는 검색을 시작할 때 불러옵니다. `build/blogContent.ts`가 메타데이터와 검색용 모듈을 생성하며, PWA는 본문과 전문 검색 파일을 사전 다운로드하지 않습니다. 새 글은 기존처럼 `src/content/posts` 또는 `src/content/organizingfiles`에 추가하면 됩니다.

프로젝트 고유 주소는 `projectData.ts`의 `slug`를 사용합니다. 프로젝트 설명 번역은 각 언어 파일의 `projectContent`에서 관리합니다.

## 품질 검증과 최적화

- `npm run verify`: lint, 번역 키 검사(`npm run check:i18n`), 테스트, 프로덕션 빌드, 검색 노출·이미지·폰트 결과 검증
- `npm run optimize:images`: 원본 PNG에서 WebP와 반응형 크기 변형을 만들고 `src/generated/images.json` 갱신
- `build/seo.ts`: 주요 페이지와 모든 글·프로젝트의 정적 HTML, canonical, JSON-LD, sitemap.xml, robots.txt, RSS, 404.html 생성
- Pretendard Variable은 npm 패키지의 공식 글자 범위별 서브셋을 Vite로 자체 호스팅합니다. 폰트와 글 본문은 PWA가 전체 사전 다운로드하지 않습니다.
- Cloudflare는 생성된 정적 경로를 제공하고, 알 수 없는 경로는 404로 처리합니다. 새 글과 프로젝트는 빌드 시 자동 반영됩니다.
- 공통 오류 화면은 홈·목록·재시도를 제공하고, 대화상자는 포커스 제한과 복원을 지원합니다. UI 문구는 `useUiText()` 또는 i18next 키로 한국어·영어·일본어를 지원합니다. 블로그 본문은 원문 언어를 유지합니다.
- `npm run smoke`: `vite preview`로 띄운 사이트를 시스템 Chrome/Edge로 열어 모든 라우트(라이트·다크)의 콘솔 에러와 axe(WCAG 2.2 AA) 위반을 점검합니다. CI에서도 실행됩니다.
- 블로그 글 frontmatter의 `category`(Frontend/Backend/AI/CS/DevOps/Notes)와 `featured: true`로 분류·대표 글을 관리합니다. `Notes`는 기본 목록에서 숨겨지고 카테고리 선택·검색 시에만 노출됩니다.
- 프로젝트를 만들며 쓴 글은 frontmatter에 `project: <slug>`(예: `run-river`, `hovie`)를 넣으면 글 하단에 해당 프로젝트 링크가 표시됩니다. slug는 `src/pages/projects/projectData.ts` 기준이며, 없는 slug면 빌드가 실패합니다.

## 환경 변수

| 이름 | 위치 | 용도 |
| --- | --- | --- |
| `VITE_FIREBASE_*` (6개) | Cloudflare 빌드 변수, GitHub Secrets | Firestore 조회수·댓글 (없으면 해당 기능만 비활성화) |
| `VITE_GA_ID` | Cloudflare 빌드 변수 | Google Analytics 4 |
| `VITE_GIT_HUB_APP_ADMIN` | Cloudflare 빌드 변수, GitHub Secrets | GitHub 활동 표시 대상 계정 (서버 프록시가 이 계정만 허용) |
| `GITHUB_TOKEN` | Cloudflare Secret (서버 전용) | GitHub API 프록시 인증 |
| `FIREBASE_SERVICE_ACCOUNT` | Cloudflare Secret (서버 전용) | 댓글 생성·수정·삭제 API의 Firestore 서비스 계정 JSON |
| `VITE_SENTRY_DSN` | Cloudflare 빌드 변수 (선택) | Sentry 에러 수집 DSN (공개 값). 없으면 에러 수집 비활성, 운영·preview 빌드에서만 동작 |
| `SENTRY_AUTH_TOKEN` | Cloudflare 빌드 변수 (선택, Secret) | 빌드 시 소스맵을 Sentry 에 업로드 (`@sentry/vite-plugin`). 업로드 후 배포물에서 `.map` 삭제 |
| `SITE_URL` | 서버 환경변수 (선택) | 댓글 API가 읽는 `sitemap.xml`의 출처를 바꿀 때만 사용 (기본: `src/constants/site.ts`) |

사이트 주소는 `src/constants/site.ts`의 `SITE_URL` 한 곳에서 관리합니다. 바꾼 뒤 `node scripts/build-resume.mjs`로 이력서 PDF를 다시 만들고, 이 문서 위쪽의 배포 주소 링크를 고칩니다.

## Firestore 규칙

- `firestore.rules`는 같은 Firebase 프로젝트를 쓰는 **포트폴리오와 Hovie의 규칙 원본**입니다. 규칙 배포는 이 저장소에서만 하세요. Hovie 저장소에서 배포하면 블로그 규칙이 사라집니다.
- `.firebaserc`로 배포 대상 프로젝트(`carrot-market-4ed07`)를 고정했습니다.
- `npm test`가 규칙 파일에 각 앱의 블록이 모두 있는지, 루트 와일드카드 허용이 없는지 검사합니다.

## 댓글 보안 구조 배포 순서

1. Cloudflare Secret에 `FIREBASE_SERVICE_ACCOUNT`를 등록한 뒤 앱 배포
2. `firebase deploy --only firestore:rules` — 클라이언트 쓰기를 막는 규칙 배포 (반드시 앱 배포 후)
3. `node scripts/migrate-comment-secrets.mjs --dry-run`(환경변수 `FIREBASE_SERVICE_ACCOUNT` 필요)으로 대상을 확인한 뒤 플래그 없이 실행 — 공개 문서에 남은 레거시 비밀번호 해시를 비공개 컬렉션으로 이관
