/** 사이트 주소의 단일 원본 — 도메인을 바꿀 때 이 한 줄만 고치면 canonical·sitemap·RSS·OG 이미지·공유 링크·API·이력서가 모두 따라감 */
export const SITE_URL = "https://gh-portfolio.kimgeonho.workers.dev";

export const SITE_HOST = new URL(SITE_URL).host;
