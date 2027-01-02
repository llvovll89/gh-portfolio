// 경력 데이터 — 프로필·이력서 화면과 빌드 타임 llms.txt 가 함께 사용
// highlights 는 i18n 키(pages.profile.personalHistory.highlights.*) — 주요 업무를 회사별로 나열
export const careers = [
    { period: "2026. 02 -", company: "nanoCompany", position: "Full-stack Developer", active: true, highlights: ["dfosStation", "dronicop"] },
    { period: "2023. 07 - 2026. 01", company: "company", position: "Frontend Developer", active: false, highlights: [] },
] as const;
