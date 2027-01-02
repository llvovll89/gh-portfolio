import type { BlogPost } from "./postMetadata";

export type BodyHit = { slug: string; excerpt: string };

/** 제목·태그·요약에서 검색어가 차지하는 비중 — 띄어쓰기 없는 합성어(상태관리)나 태그는 본문 검색 엔진이 놓치므로 여기서 부분 문자열로 잡음 */
function metadataScore(post: BlogPost, query: string): number {
    const has = (text?: string) => !!text && text.toLowerCase().includes(query);
    if (has(post.title)) return 3;
    if (post.tags?.some(tag => has(tag))) return 2;
    if (has(post.summary)) return 1;
    // 여러 단어면 제목·태그·요약을 합쳐 모든 단어가 있을 때만
    const terms = query.split(/\s+/).filter(Boolean);
    if (terms.length < 2) return 0;
    const combined = [post.title, ...(post.tags ?? []), post.summary ?? ""].join(" ").toLowerCase();
    return terms.every(term => combined.includes(term)) ? 1 : 0;
}

/**
 * 메타데이터 일치(제목 > 태그 > 요약)를 먼저, 그다음 본문 검색 순위 순으로 합침.
 * 본문에서 찾은 글은 body 에 발췌문을 넣어 목록 카드가 기존 스니펫 규칙으로 보여 주게 함
 */
export function mergeSearchResults(posts: BlogPost[], query: string, hits: BodyHit[]): BlogPost[] {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return posts;
    const rank = new Map(hits.map((hit, index) => [hit.slug, index]));
    const excerpt = new Map(hits.map(hit => [hit.slug, hit.excerpt]));
    return posts
        .map(post => ({ post, score: metadataScore(post, normalized), rank: rank.get(post.slug) ?? Infinity }))
        .filter(item => item.score > 0 || item.rank !== Infinity)
        .sort((a, b) => b.score - a.score || a.rank - b.rank || b.post.date.localeCompare(a.post.date))
        .map(({ post }) => ({ ...post, body: excerpt.get(post.slug) ?? "" }));
}
