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
