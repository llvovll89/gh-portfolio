import type { BodyHit } from "./searchRanking";

type PagefindResult = { data: () => Promise<{ url: string; excerpt: string }> };
type Pagefind = {
    options: (options: { excerptLength?: number }) => Promise<void>;
    search: (query: string) => Promise<{ results: PagefindResult[] }>;
};

// 빌드 후 `pagefind` 가 dist/pagefind 에 만든 정적 인덱스 — 검색어에 필요한 조각만 받아 전체 본문(약 210KB)을 내려받지 않음
const PAGEFIND_URL = "/pagefind/pagefind.js";
// 결과마다 발췌 조각을 따로 받으므로 상위 결과만
const MAX_HITS = 30;

let loader: Promise<Pagefind> | null = null;

function loadPagefind(): Promise<Pagefind> {
    loader ??= import(/* @vite-ignore */ PAGEFIND_URL)
        .then(async (module: Pagefind) => {
            await module.options({ excerptLength: 30 });
            return module;
        })
        .catch((error: unknown) => {
            loader = null;
            throw error;
        });
    return loader;
}

/** `/blog/<인코딩된 slug>/` → slug */
export function slugFromPagefindUrl(url: string): string {
    const path = decodeURIComponent(url).replace(/^\/blog\//, "").replace(/\/(index\.html)?$/, "");
    return path;
}

function plainText(html: string): string {
    return new DOMParser().parseFromString(html, "text/html").body.textContent?.trim() ?? "";
}

/** 본문 전문 검색 — 인덱스가 없는 환경(dev 서버 등)에서는 reject 되어 호출 측이 기존 검색으로 대체 */
export async function searchPostBodies(query: string): Promise<BodyHit[]> {
    const pagefind = await loadPagefind();
    const { results } = await pagefind.search(query);
    const data = await Promise.all(results.slice(0, MAX_HITS).map(result => result.data()));
    return data.map(item => ({ slug: slugFromPagefindUrl(item.url), excerpt: plainText(item.excerpt) }));
}
