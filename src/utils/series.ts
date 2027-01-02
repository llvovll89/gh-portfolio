import type { BlogPost } from "./postMetadata";

export type PostSeries = { name: string; posts: BlogPost[]; index: number };

const byReadingOrder = (a: BlogPost, b: BlogPost) =>
    (a.seriesOrder ?? Infinity) - (b.seriesOrder ?? Infinity) || a.date.localeCompare(b.date) || a.slug.localeCompare(b.slug);

/** 같은 frontmatter `series` 를 가진 글을 읽는 순서(seriesOrder → 날짜 → slug)로 묶고 현재 글의 위치를 반환. 한 편뿐이면 시리즈로 보지 않음 */
export function getSeries(post: Pick<BlogPost, "slug" | "series">, allPosts: BlogPost[]): PostSeries | null {
    if (!post.series) return null;
    const posts = allPosts.filter(candidate => candidate.series === post.series).sort(byReadingOrder);
    const index = posts.findIndex(candidate => candidate.slug === post.slug);
    return posts.length > 1 && index >= 0 ? { name: post.series, posts, index } : null;
}
