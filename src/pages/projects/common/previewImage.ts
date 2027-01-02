import type { Project } from "../projectData";

/**
 * 카드 이미지의 원본 경로와 sizes — 화면(ProjectPreview)과 HTML 의 이미지 preload(build/seo.ts)가 같은 파일을 고르도록 공유.
 * 세로로 긴 모바일 화면은 카드 높이에 맞춰 좁게 보이므로 sizes 도 그 너비로 지정
 */
export const previewImage = (project: Project) => ({
    src: project.previewImage ?? project.image,
    sizes: project.previewLayout === "mobile"
        ? "(max-width: 639px) 200px, 260px"
        : "(max-width: 639px) calc(100vw - 32px), (max-width: 1023px) 50vw, 520px",
});

/** 홈 첫 화면의 프로젝트 창 — 가로로 넓은 자리라 카드용 모바일 화면 대신 원본 화면을 사용. 홈 HTML 의 preload 와 공유 */
export const showcaseImage = (project: Project) => ({
    src: project.image,
    sizes: "(max-width: 767px) calc(100vw - 32px), (max-width: 1100px) 65vw, 780px",
});
