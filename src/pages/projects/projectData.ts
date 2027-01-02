import { SITE_URL } from "../../constants/site";

export interface Project {
    id: number;
    slug: string;
    title: string;
    image: string;
    previewImage?: string;
    previewLayout?: "mobile" | "meal";
    featuredOrder?: number;
    scale: string;
    description: string;
    detailedDescription: string;
    link: {
        repositoryUrl: string;
        projectUrl: string;
        /** Vercel 한도로 막혀 Cloudflare로 옮기는 동안 링크를 닫아 둠. 옮기면 주소를 바꾸고 지운다. */
        linkPaused?: boolean;
    };
    skills: string[];
    projectMembers: string[];
    featured?: boolean;
    role?: string;
    challenge?: string;
    contributions?: string[];
    outcome?: string;
    /** 설계·기술 선택과 그 이유 */
    decisions?: string[];
    /** 측정 가능한 결과 (수치 근거) */
    metrics?: string[];
    /** 상세 상단에 크게 보여 줄 대표 수치 — metrics 의 첫 항목을 수치와 설명으로 나눈 것 */
    highlight?: { value: string; label: string };
    /** 신호가 약한 프로젝트 — 목록 하단에 배치하고 홈에서 제외 */
    archived?: boolean;
    status?: "updating" | "incomplete";
}

export const projects = [
    {
        id: 9,
        slug: "coding-playground",
        title: "꼬마 코딩",
        scale: "개인 프로젝트",
        featuredOrder: 1,
        featured: true,
        image: "/assets/images/projects/coding-playground.png",
        link: {
            repositoryUrl: "https://github.com/llvovll89/coding-playground",
            projectUrl: "https://coding-playground.kimgeonho.workers.dev/",
        },
        description: "초등학교 입학 무렵의 아이가 글자를 입력하지 않고 그림 카드로 코딩을 처음 배우는 놀이 앱입니다.",
        detailedDescription: "그림 카드를 순서대로 놓으면 지렁이가 그대로 움직여 별을 먹으러 가는 코딩 놀이입니다. 순서에서 시작해 디버깅, 반복, 조건, 함수, 길 찾기 알고리즘까지 12단계 96문제로 이어지고, 푼 카드는 파이썬 코드로 바꿔 볼 수 있습니다. 코드를 읽고 푸는 문제, 색칠 놀이, 둘이서 풀기, 종이 활동지도 있습니다. 어른 화면에서는 진도와 쉬는 시간을 관리하고, 기록은 서버로 보내지 않고 기기에만 저장합니다.",
        skills: ["React", "TypeScript", "Vite", "Tailwind CSS", "PWA", "Playwright", "Vercel"],
        projectMembers: ["김건호"],
        role: "기획, UI·캐릭터 디자인, 프론트엔드, 테스트, 배포",
        challenge: "아직 글을 배우는 아이가 어른의 설명 없이도 다음에 할 일을 알 수 있어야 했고, 집에 있는 오래된 태블릿에서도 열려야 했습니다.",
        contributions: [
            "순차·반복·조건·함수를 카드로 배우는 12단계 96문제와 단계별 그림 설명",
            "놓은 카드를 파이썬 코드로 바꿔 한 줄씩 실행해 보는 '진짜 코드' 화면",
            "한 기기에서 아이 네 명까지 기록 분리, 파일로 옮기기, 오프라인 설치 지원",
        ],
        outcome: "카드 한 장 놓기에서 시작해 직접 파이썬 코드를 써 보는 데까지 한 앱 안에서 이어지게 했습니다.",
        decisions: [
            "틀려도 점수를 깎지 않고, 실패 횟수에 따라 고칠 자리 → 필요한 카드 → 시범 순서로 도움을 늘림",
            "문제·규칙·힌트를 화면과 분리해, 풀 수 없는 문제나 답이 둘인 문제를 추가하면 테스트가 실패하도록 구성",
            "iPadOS 15.4와 Chrome 104까지 지원하고, 더 오래된 브라우저에는 깨진 화면 대신 업데이트 안내를 표시",
        ],
        highlight: { value: "10.3초 → 1.1초", label: "느린 통신(1.6Mbps)과 CPU 6배 지연 조건에서 한글 글꼴이 표시되기까지" },
        metrics: [
            "느린 통신(1.6Mbps)과 CPU 6배 지연 조건에서 한글 글꼴 표시 10.3초 → 1.1초",
            "단위 테스트 91개로 문제 풀이와 힌트, 글꼴 누락 검사",
        ],
    },
    {
        id: 10,
        slug: "glance",
        title: "한눈 컴퓨터 가이드",
        scale: "개인 프로젝트",
        image: "/assets/images/projects/glance.png",
        link: {
            repositoryUrl: "https://github.com/llvovll89/glance_project",
            projectUrl: "https://glanceproject.vercel.app/",
            linkPaused: true,
        },
        description: "컴퓨터가 낯선 사람이 증상을 고르면, 확인한 결과에 따라 다음 점검을 알려 주는 PC 문제 해결·학습 앱입니다.",
        detailedDescription: "화면이 안 나오거나 인터넷이 끊기는 것 같은 30가지 증상을 골라 한 단계씩 점검하는 한국어 가이드입니다. 점검 이력과 메모를 저장해 이어서 하거나 다시 볼 수 있고, 39가지 개념 설명과 용어 사전, 24문제 퀴즈로 기초를 익힙니다. Windows·macOS·Linux에서 내 PC 사양을 가져와 점검 기록에 붙일 수 있고, 실제 파일을 건드리지 않는 명령어 연습장도 제공합니다.",
        skills: ["React", "TypeScript", "Vite", "Tailwind CSS", "Mantine", "Playwright", "Vercel"],
        projectMembers: ["김건호"],
        role: "기획, 콘텐츠 설계, UI 설계, 프론트엔드, 테스트",
        challenge: "용어를 모르는 입문자도 스스로 점검할 수 있어야 했고, 잘못된 진단이나 위험한 분해 안내로 이어지지 않아야 했습니다.",
        contributions: [
            "증상 30종의 단계별 점검과 결과에 따른 분기, 점검 이력 최대 50개 저장",
            "Windows·macOS·Linux 사양 수집 명령과 결과 미리보기·적용",
            "3개 셸 21개 미션 연습장, 개념 설명 39종, 용어 사전과 퀴즈",
        ],
        outcome: "증상 찾기부터 점검, 기록 복사, 관련 개념 학습까지 한 화면 흐름으로 이었습니다.",
        decisions: [
            "고장을 단정하지 않고 사용자가 확인한 결과로 다음 단계를 고르며, 분해나 부품 교체는 안내하지 않음",
            "웹이 PC 사양을 직접 읽을 수 없어, 사용자가 실행한 명령의 결과에서 허용한 8개 항목만 가져옴",
            "공유 링크에는 점검 메모와 PC 사양을 넣지 않고 브라우저에만 보관",
        ],
        metrics: [
            "초기 JS 584KB → 538KB, 이후 550KB를 넘으면 CI가 실패하도록 예산 설정",
            "사양 수집 명령을 Windows·macOS·Ubuntu CI에서 실제로 실행해 검증",
        ],
    },
    {
        id: 8,
        slug: "language-study-room",
        title: "네 언어 공부노트",
        scale: "개인 프로젝트",
        image: "/assets/images/projects/language-study-room.png",
        link: {
            repositoryUrl: "https://github.com/llvovll89/Language-Study-Room",
            projectUrl: "https://language-study-room.vercel.app/",
            linkPaused: true,
        },
        description: "한 문장을 한국어·日本語·中文·English로 나란히 익히는, 모든 외국어 문장에 한글 발음을 붙인 공부노트입니다.",
        detailedDescription: "한국어만 아는 학습자를 위해 같은 문장을 일본어·중국어·영어로 나란히 비교하고, 모든 외국어 문장에 한글 발음과 높낮이·속도 표기를 붙인 공부노트입니다. 기본·중급·심화 3단계마다 문법 개념을 먼저 익힌 뒤 단어와 회화로 넘어가며, 여행 탭의 '보여 주기 카드', TOEIC 탭, 자동 생성 문제와 랜덤 시험, 오답 노트, 발음 듣기와 4개 언어 검색을 제공합니다. React Router prerender 웹앱(PWA 오프라인)과 JS 없이도 열리는 단일 HTML 두 결과물이 같은 콘텐츠 원본을 공유합니다.",
        skills: ["React", "TypeScript", "React Router", "Tailwind CSS", "Vite", "PWA", "Playwright", "Vercel"],
        projectMembers: ["김건호"],
        role: "기획, 콘텐츠 설계, 프론트엔드, 테스트, 배포",
        contributions: [
            "데이터 단일 원본을 웹앱과 단일 HTML이 공유하는 구조와 데이터 검증 스크립트",
            "React Router prerender + route loader로 페이지별 데이터만 포함 (JS 번들 202KB → 12KB)",
            "JS 꺼짐·오프라인·모바일 환경을 포함한 Playwright E2E와 서비스 워커 오프라인 지원",
        ],
        challenge: "한국어만 아는 학습자가 일본어·중국어·영어 문장을 발음까지 함께 익힐 수 있어야 했고, JS가 꺼진 환경이나 오프라인에서도 열려야 했습니다.",
        outcome: "하나의 콘텐츠 원본으로 PWA 웹앱과 단일 HTML 두 결과물을 함께 배포하고, 페이지별 JS 번들을 202KB에서 12KB로 줄였습니다.",
        decisions: [
            "모든 주제를 미리 받는 대신 앱 뼈대와 목록만 미리 받고, 한 번 연 주제만 저장해 오프라인에서 열리게 함",
            "일본어는 가나만 읽히면 단어 경계를 놓쳐 억양이 어색해지므로, 한자가 섞인 원문으로 읽게 함",
        ],
        highlight: { value: "5.5MB → 895KB", label: "새 버전을 받을 때 미리 받는 양 (파일 173개 → 24개)" },
        metrics: [
            "새 버전을 받을 때 미리 받는 양 173개 파일 5.5MB → 24개 파일 895KB",
            "데이터가 든 JS 청크 202KB → 12KB",
        ],
    },
    {
        id: 7,
        slug: "gh-arcade",
        title: "GH ARCADE",
        scale: "개인 프로젝트",
        image: "/assets/images/projects/variety-gaming-platform.png",
        link: {
            repositoryUrl: "https://github.com/llvovll89/Variety_Gaming_Platform",
            projectUrl: "https://variety-gaming-platform.kimgeonho.workers.dev/",
        },
        description: "덱빌딩·3D 격투·퍼즐·전술 RPG부터 아이용 게임까지, 브라우저에서 바로 플레이하는 웹 게임 플랫폼입니다.",
        detailedDescription: "별빛 야간열차(덱빌딩 로그라이크), 밥상 대격돌(3D 격투), 유령 이삿짐센터(3D 퍼즐), 삼국지 패업 PK(육각 턴제 전략) 등 다양한 장르의 게임을 브라우저에서 바로 즐길 수 있는 웹 게임 플랫폼입니다. 쉬는 시간에 맞춰 게임을 골라 주는 '지금 한 판', 매일 바뀌는 '오늘의 도전', 기록·업적을 제공하며, 모든 게임이 공통 키트(스토어·대화상자·플레이 기록 훅)를 공유하도록 설계했습니다.",
        skills: ["React", "TypeScript", "Vite", "Tailwind CSS", "Three.js", "Zod", "Vercel"],
        projectMembers: ["김건호"],
        role: "플랫폼 기획, UI 설계, 게임 개발, 배포",
        contributions: ["시간대별 추천·오늘의 도전·기록과 업적 등 플랫폼 메타 시스템 설계", "덱빌딩·3D 격투·퍼즐·전술 RPG 등 장르별 게임 구현 (Three.js)", "게임 공통 키트(스토어·대화상자·플레이 기록 훅)와 ESLint·CI 도입"],
        challenge: "장르가 서로 다른 여러 게임을 한 플랫폼에 담으면서도, 게임마다 상태·대화상자·플레이 기록 로직이 중복되지 않아야 했습니다.",
        outcome: "덱빌딩·3D 격투·퍼즐·턴제 전략 등 여러 장르의 게임을 공통 키트 위에서 만들어 브라우저에서 바로 플레이할 수 있게 했습니다.",
        decisions: [
            "게임 루프와 상태는 React 밖의 엔진이 갖고, 점수·체력처럼 보여 줄 값만 넘겨 매 프레임 다시 그리는 문제를 없앰",
            "게임 규칙은 화면을 모르게 하고 난수를 시드로 주입해, 브라우저 없이 전투 결과와 미로 생성을 테스트",
            "턴제 전략의 AI도 플레이어와 같은 명령 함수를 쓰게 해 전투 규칙이 두 벌로 갈라지지 않게 함",
        ],
        highlight: { value: "10.4MB → 1.8MB", label: "삼국 진형 디펜스 메뉴에서 받는 그림" },
        metrics: [
            "삼국 진형 디펜스 메뉴에서 받는 그림 10.4MB → 1.8MB",
            "19개 게임을 한 플랫폼에서 제공하고, 허브와 모든 게임에서 게임패드 지원",
        ],
    },
    {
        id: 1,
        slug: "hovie",
        title: "Hovie",
        scale: "개인 프로젝트",
        image: "/assets/images/projects/hovie.png",
        featuredOrder: 3,
        link: {
            repositoryUrl: "https://github.com/llvovll89/hovie",
            projectUrl: "https://hovie.vercel.app/",
            linkPaused: true,
        },
        description:
            "영화·TV 시리즈를 탐색하고, 어디서 보는지 확인하고, 감상 기록과 리뷰를 남기는 개인 영화 플랫폼입니다.",
        detailedDescription:
            "TMDB API 기반으로 트렌딩·개봉 예정·작품 비교와 장르·평점·러닝타임·한국 OTT 조건 탐색, 출연진·예고편·OTT 스트리밍 정보가 담긴 상세 화면을 제공합니다. Firebase로 위시리스트·별점 감상 기록·시즌별 회차 체크·리뷰를 사용자별로 관리하고, 남은 시간과 구독 OTT로 '오늘 볼 작품'을 골라 주며, 저장한 작품을 링크로 공유할 수 있습니다. 다크·라이트 테마와 모바일 하단 탭 내비게이션을 지원합니다.",
        skills: ["React", "TypeScript", "Vite", "Tailwind CSS", "React Router", "TMDB API", "Firebase", "Vercel"],
        projectMembers: ["김건호"],
        featured: true,
        role: "기획, UI 설계, 프론트엔드, Firebase 연동, 배포",
        challenge: "방대한 작품 정보 속에서 '무엇을, 어디서 볼지' 결정하고 감상 기록까지 이어지는 흐름이 필요했습니다.",
        contributions: [
            "통합검색(자동완성·키보드 이동·이전 요청 취소)과 OTT·평점·러닝타임 조건 탐색, 무한 스크롤",
            "Firestore 트랜잭션 기반 위시리스트·감상 기록·회차별 체크와 공유 목록 스냅샷",
            "TV 시리즈를 영화 타입으로 정규화해 카드·상세 컴포넌트 재사용, CSS 변수 기반 다크·라이트 테마",
        ],
        outcome: "탐색부터 시청처 확인, 감상 기록과 공유까지 하나의 반응형 흐름으로 완성했습니다.",
        decisions: [
            "영화와 TV가 같은 숫자 ID를 쓸 수 있어 종류별로 문서를 나누고, 예전 기록은 원본을 남긴 채 옮김",
            "공유 목록은 계정과 별점을 뺀 고정 사본으로 만들어, 링크로 개인 기록이 드러나지 않게 함",
        ],
        highlight: { value: "위반 0개", label: "홈·검색·상세·공유 목록 등 6개 화면의 axe 접근성 자동 검사 (2026년 10월)" },
        metrics: [
            "홈·검색·상세·공유 목록 등 6개 화면에서 axe 접근성 자동 검사 위반 0개 (2026년 10월)",
        ],
    },
    {
        id: 2,
        slug: "run-river",
        title: "Run River",
        scale: "개인 프로젝트",
        image: "/assets/images/projects/run-river.png",
        previewImage: "/assets/images/projects/run-river-mobile.png",
        previewLayout: "mobile",
        featuredOrder: 2,
        link: {
            repositoryUrl: "https://github.com/llvovll89/Run-River",
            projectUrl: "https://run-river.vercel.app/",
            linkPaused: true,
        },
        description: "GPS로 러닝·하이킹을 기록하고, 인터넷이 끊겨도 오프라인 지도로 이어서 쓸 수 있는 모바일 운동 앱입니다.",
        detailedDescription: "목표 거리·시간을 정하고 GPS로 경로와 페이스를 기록하는 러닝·하이킹 앱입니다. MapLibre GL 기반 공통 지도(OpenFreeMap)와 PMTiles 오프라인 지도 저장으로 신호가 약한 산길에서도 기록을 이어 가며, KMZ 코스 불러오기와 GPX 내보내기를 지원합니다. Next.js PWA와 Capacitor로 iOS·Android 네이티브 앱(백그라운드 GPS, 기기 저장·복구)까지 하나의 코드로 제공합니다.",
        skills: ["Next.js", "TypeScript", "Tailwind CSS", "Supabase", "MapLibre GL", "PMTiles", "Capacitor", "PWA", "Vercel"],
        projectMembers: ["김건호"],
        featured: true,
        role: "제품 기획, 풀스택 개발, PWA",
        challenge: "신호가 약하거나 끊긴 환경에서도 GPS 기록과 지도가 멈추지 않아야 했습니다.",
        contributions: ["MapLibre 공통 지도와 PMTiles 오프라인 지도 저장", "GPS 기록·기기 저장과 복구, KMZ/GPX 코스 연동", "Capacitor iOS·Android 앱과 PWA 오프라인 대응"],
        outcome: "러닝부터 오프라인 하이킹까지 웹·iOS·Android에서 하나의 코드로 기록하는 경험을 완성했습니다.",
        decisions: [
            "GPS가 튄 지점을 고정 거리가 아니라 걸린 시간 대비 속도로 걸러, 신호가 끊겼다 돌아와도 거리가 이어서 쌓이게 함",
            "외부 서버의 글꼴이 화면을 막아 약한 신호에서 흰 화면이 뜨던 문제를, 글꼴을 앱에 넣고 미리 저장해 해결",
            "지역 지도는 앱에 넣지 않고 사용자가 고른 곳만 기기에 저장",
        ],
        metrics: [
            "시청→광화문 도보 경로가 자동차 기준(1,422m·131초)으로 나오던 오류를 실제 도보 기준(1,182m·945초)으로 수정",
            "웹·Android·iOS 빌드와 테스트를 CI에서 자동 실행",
        ],
    },
    {
        id: 3,
        slug: "kimgeonho-dev",
        title: "kimgeonho.dev",
        scale: "개인 프로젝트",
        image: "/assets/images/projects/kimgeonho.png",
        link: {
            repositoryUrl: "https://github.com/llvovll89/gh-portfolio",
            projectUrl: SITE_URL + "/",
        },
        description:
            "VS Code UI 컨셉을 적용한 인터랙티브 포트폴리오 웹사이트입니다.",
        detailedDescription:
            "VS Code의 UI를 모티브로 제작한 포트폴리오 웹사이트입니다. 사이드바, 터미널, 단축키 등 개발 환경의 친숙한 인터페이스를 활용하여 독특한 사용자 경험을 제공합니다. 프로젝트 소개, 블로그 포스팅, GitHub 연동 기능을 포함하고 있으며, 다양한 테마와 키보드 단축키를 지원합니다.",
        skills: ["React", "TypeScript", "Vite", "Tailwind CSS", "React Router", "Firebase", "i18next", "PWA", "Cloudflare Workers"],
        projectMembers: ["김건호"],
        role: "UX 설계, 프론트엔드, 콘텐츠 운영",
        challenge: "VS Code 콘셉트를 유지하면서 비개발자도 핵심 정보를 쉽게 찾을 수 있어야 했습니다.",
        contributions: ["탭과 사이드바 기반 정보 구조 구현", "테마와 키보드 단축키 지원", "프로젝트와 기술 블로그 통합"],
        outcome: "개발 도구의 개성을 포트폴리오 탐색 경험으로 확장했습니다.",
        decisions: [
            "블로그 글은 빌드 타임에 메타데이터와 본문을 분리해 목록에는 메타만 싣고, 본문은 글에 진입할 때 지연 로드",
            "GitHub 토큰은 Cloudflare Workers 프록시에만 두고 경로·쿼리를 화이트리스트로 검증해 노출 범위를 최소화",
            "댓글 비밀번호는 서버에서 scrypt 해시로 검증하고, 해시는 클라이언트가 읽을 수 없는 컬렉션에 분리 저장",
        ],
        highlight: { value: "328개 → 45개", label: "PWA가 미리 받는 파일 수 (2.1MB → 1.8MB)" },
        metrics: [
            "PWA precache 328개 → 45개 파일, 2.1MB → 1.8MB로 축소",
            "블로그 67편 정적 프리렌더 + 글마다 OG 이미지 자동 생성",
            "WCAG 2.2 AA 기준 점검 후 키보드 트랩·대비·라벨 등 20여 개 항목 개선",
            "한국어·영어·일본어 3개 언어 지원",
        ],
    },
    {
        id: 4,
        slug: "meallog",
        title: "MealLog",
        scale: "개인 프로젝트",
        image: "/assets/images/projects/meallog.png",
        previewLayout: "meal",
        link: {
            repositoryUrl: "https://github.com/llvovll89/MealLog",
            projectUrl: "https://meallog-dev.vercel.app/",
            linkPaused: true,
        },
        description:
            "오늘 먹을 메뉴를 빠르게 정하고 바로 기록하는 식단 관리 웹 앱입니다.",
        detailedDescription:
            "시간대와 취향, 못 먹는 재료를 고르면 메뉴와 추천 이유를 함께 보여 주고, 그 자리에서 식사로 기록하는 앱입니다. 기본 메뉴 72가지에 직접 만든 메뉴를 더할 수 있으며, 식사 사진과 칼로리, 체중 변화, 식사 패턴을 모아 봅니다. 기록과 사진은 서버 없이 기기에만 저장하고, 파일로 백업하고 복원할 수 있습니다. PWA로 설치해 앱처럼 쓸 수 있습니다.",
        skills: ["React", "TypeScript", "Vite", "Tailwind CSS", "PWA"],
        projectMembers: ["김건호"],
        role: "기획, UI 설계, 프론트엔드, 배포",
        challenge: "매번 메뉴를 고르고 식사·체중을 따로 기록하는 번거로움을 줄이면서, 개인 건강 데이터를 서버에 맡기지 않아야 했습니다.",
        contributions: [
            "72가지 기본 메뉴와 취향·제외 재료 24종을 반영하고 최근 먹은 메뉴를 피하는 추천",
            "식사 기록·칼로리 추적·체중 변화와 식사 패턴 분석, BMI 계산기",
            "기록은 LocalStorage, 사진은 IndexedDB에 저장하고 사진까지 담아 백업·복원",
        ],
        outcome: "메뉴 추천부터 식사·체중 기록과 분석까지 서버 없이 기기 안에서 동작하는 PWA로 완성했습니다.",
        decisions: [
            "알레르기와 못 먹는 재료는 점수를 깎는 대신 후보에서 먼저 빼고, 재료 정보가 없는 메뉴도 함께 제외",
            "추천 점수를 선호·칼로리·다양성·시간대로 나눠, 왜 이 메뉴인지 화면에서 보여 줌",
        ],
    },
    {
        id: 5,
        slug: "wedding-plan",
        archived: true,
        title: "Wedding Plan",
        scale: "개인 프로젝트",
        image: "/assets/images/projects/weddingPlan.png",
        link: {
            repositoryUrl: "https://github.com/llvovll89/wedding-plan",
            projectUrl: "https://wedding-plan-gh.vercel.app/",
            linkPaused: true,
        },
        description:
            "결혼식 준비를 돕는 웨딩 플랜 웹 애플리케이션입니다.",
        detailedDescription:
            "결혼식 준비를 체계적으로 관리할 수 있도록 돕는 웨딩 플랜 웹 애플리케이션입니다. 웨딩 일정 관리, 예산 계획, 체크리스트 등 다양한 기능을 제공하며, Firebase를 활용한 실시간 데이터 동기화와 인증 기능을 지원합니다.",
        skills: ["React", "TypeScript", "Vite", "Tailwind CSS", "Firebase", "Vercel"],
        projectMembers: ["김건호"],
    },
    {
        id: 6,
        slug: "balance-plan",
        title: "잔고플랜",
        scale: "개인 프로젝트",
        image: "/assets/images/projects/잔고플랜.png",
        link: {
            repositoryUrl: "https://github.com/llvovll89/household_account_book",
            projectUrl: "https://balance-plan.vercel.app/",
            linkPaused: true,
        },
        description: "수입·지출·예산에 계좌 잔고와 대출·구독까지 한곳에서 관리하는 개인 재무 PWA입니다.",
        detailedDescription: "수입/지출 기록, 카테고리별 예산, 정기 내역 자동 반영, 월별·연간 분석을 제공하는 개인 재무 관리 PWA입니다. 기준일 잔액으로 실제 계좌 잔고를 추적하고, 대출 상환에 따른 남은 원금·완납 예정월과 순자산 추이, 구독(연간·달러 요금 포함), 계좌 간 이체·카드 대금 기록, 납부·예산 알림 센터를 지원합니다. 비로그인 시 기기에 저장하고, 로그인하면 Firebase로 동기화합니다.",
        skills: ["React", "TypeScript", "Vite", "Tailwind CSS", "Firebase", "Recharts", "PWA", "Vercel"],
        projectMembers: ["김건호"],
        role: "기획, UI 설계, 프론트엔드, Firebase 연동, 배포",
        challenge: "가계부 기록만으로는 실제 계좌 잔고·대출 원금·구독 비용 같은 재무 상태를 한눈에 파악하기 어려웠습니다.",
        contributions: [
            "기준일 잔액 기반 실제 계좌 잔고 추적과 계좌 간 이체·카드 대금 기록",
            "대출 상환에 따른 남은 원금·완납 예정월, 순자산 추이와 월별·연간 분석 (Recharts)",
            "비로그인 시 기기 저장, 로그인 시 Firebase 동기화와 납부·예산 알림 센터",
        ],
        outcome: "수입·지출부터 잔고·대출·구독까지 개인 재무를 한곳에서 관리하는 PWA로 완성했습니다.",
        decisions: [
            "차트·달력·엑셀 기능은 열 때만 받고, 첫 화면 용량이 정한 예산을 넘으면 빌드 검사가 실패하도록 구성",
            "여러 기기에서 동시에 고치면 덮어쓰지 않고, 항목별 버전을 비교해 충돌을 알림",
        ],
        highlight: { value: "408KB → 218KB", label: "홈 화면 초기 JS (gzip 기준, 47% 감소)" },
        metrics: [
            "홈 화면 초기 JS 408KB → 218KB (gzip 기준, 47% 감소)",
            "PWA 설치 때 미리 받는 양 1.8MB → 1.2MB",
        ],
    },
] as Project[];

export const featuredProjects = projects.filter(project => project.featured)
    .sort((a, b) => (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99));
