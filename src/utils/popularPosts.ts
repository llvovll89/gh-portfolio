import type { BlogPost } from "./postMetadata";

const NOTES_CATEGORY = "Notes";

/** 조회수 상위 글 (개인 메모 Notes 제외, 조회수가 같으면 최신 글 먼저) */
export function topPostsByViews(posts: BlogPost[], counts: Map<string, number>, limit = 5): { post: BlogPost; views: number }[] {
    return posts
        .filter(post => post.category !== NOTES_CATEGORY && (counts.get(post.slug) ?? 0) > 0)
        .map(post => ({ post, views: counts.get(post.slug) ?? 0 }))
        .sort((a, b) => b.views - a.views || b.post.date.localeCompare(a.post.date))
        .slice(0, limit);
}
