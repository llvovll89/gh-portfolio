import type { Project } from "../projectData";

/** 홈 첫 화면의 프로젝트 창 — 앱(HomeShowcase)과 미리 그린 HTML(build/seo.ts)이 같은 파일을 고르도록 공유 */
export const showcaseImage = (project: Project) => ({
    src: project.image,
    sizes: "(max-width: 767px) calc(100vw - 32px), (max-width: 1100px) 65vw, 780px",
});

/** 프로젝트 목록의 대표 프로젝트 — 화면과 HTML 의 이미지 preload(build/seo.ts)가 공유 */
export const featureImage = (project: Project) => ({
    src: project.image,
    sizes: "(max-width: 767px) calc(100vw - 32px), (max-width: 1100px) 45vw, 640px",
});
