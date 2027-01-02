import type { BlogPost } from "./loadPosts";
import { fuseSearch } from "./fuseSearch";

/**
 * 모든 포스트에서 사용된 태그를 추출하고 알파벳 순으로 정렬
 */
export function extractAllTags(posts: BlogPost[]): string[] {
    const tagSet = new Set<string>();

    posts.forEach((post) => {
        post.tags?.forEach((tag) => tagSet.add(tag));
    });

    return Array.from(tagSet).sort((a, b) => a.localeCompare(b));
}

export function extractAllCategories(posts: BlogPost[]): string[] {
    const categorySet = new Set<string>();

    posts.forEach((post) => {
        if (post.category?.trim()) {
            categorySet.add(post.category.trim());
        }
    });

    return Array.from(categorySet).sort((a, b) => a.localeCompare(b));
}

/**
 * 검색 점수 계산 (Search.tsx의 scoreRoute 패턴 참고)
 */
export function scorePost(
    post: BlogPost,
    keywords: string[],
    fullQueryLower: string
): number {
    const titleLower = post.title.toLowerCase();
    const summaryLower = (post.summary || post.body || "").toLowerCase();
    const tagsLower = (post.tags || []).map((t) => t.toLowerCase());

    let score = 0;

    // 제목 완전 일치
    if (titleLower === fullQueryLower) {
        score += 200;
    }

    // 제목 시작 일치
    if (titleLower.startsWith(fullQueryLower)) {
        score += 120;
    }

    // 제목 포함
    if (titleLower.includes(fullQueryLower)) {
        score += 50;
    }

    // 요약 포함
    if (summaryLower.includes(fullQueryLower)) {
        score += 30;
    }

    // 각 키워드별 점수 계산
    let matchedCount = 0;
    for (const keyword of keywords) {
        let matched = false;

        // 제목에서 키워드 매칭
        if (titleLower.includes(keyword)) {
            score += 20;
            matched = true;
            // 시작 위치 보너스
            if (titleLower.startsWith(keyword)) {
                score += 15;
            }
        }

        // 요약에서 키워드 매칭
        if (summaryLower.includes(keyword)) {
            score += 10;
            matched = true;
        }

        // 태그 매칭
        for (const tag of tagsLower) {
            if (tag === keyword) {
                score += 40; // 완전 일치
                matched = true;
            } else if (tag.includes(keyword)) {
                score += 20; // 부분 일치
                matched = true;
            }
        }

        if (matched) {
            matchedCount++;
        }
    }

    // 모든 키워드 매칭 보너스
    if (keywords.length > 0 && matchedCount === keywords.length) {
        score += 40;
    }

    // 짧은 제목 우대 (더 정확한 일치로 간주)
    score += Math.max(0, 20 - post.title.length * 0.5);

    return score;
}

/**
 * 검색어와 태그 필터를 적용하여 포스트 필터링
 */
export function filterPosts(
    posts: BlogPost[],
    searchQuery: string,
    selectedTags: string[],
    selectedCategory: string
): BlogPost[] {
    // 전문 검색 — Fuse.js (제목 · 태그 · 요약 · 본문 모두 포함)
    // 필터 결과(매번 새 배열)가 아닌 전체 목록으로 검색해야 Fuse 인덱스가 캐시됨 → 이후 필터를 적용해도 관련도 순서는 유지
    let filtered = searchQuery.trim() ? fuseSearch(posts, searchQuery) : posts;

    if (selectedCategory.trim()) {
        filtered = filtered.filter(
            (post) => (post.category ?? "") === selectedCategory,
        );
    }

    // 태그 필터 적용 (AND 조건: 선택한 모든 태그를 포함해야 함)
    if (selectedTags.length > 0) {
        filtered = filtered.filter((post) => {
            if (!post.tags || post.tags.length === 0) return false;
            return selectedTags.every((selectedTag) =>
                post.tags!.includes(selectedTag)
            );
        });
    }

    return filtered;
}

/**
 * 날짜 기준으로 포스트 정렬
 */
export function sortPosts(
    posts: BlogPost[],
    order: "asc" | "desc"
): BlogPost[] {
    const sorted = [...posts];

    sorted.sort((a, b) => {
        if (order === "desc") {
            return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
        } else {
            return a.date > b.date ? 1 : a.date < b.date ? -1 : 0;
        }
    });

    return sorted;
}

/**
 * 태그별로 포스트 그룹화
 * 포스트 개수가 많은 순 → 태그명 알파벳 순으로 정렬
 */
export function groupPostsByTag(posts: BlogPost[]): Record<string, BlogPost[]> {
    const grouped: Record<string, BlogPost[]> = {};

    // 각 포스트를 해당 태그 그룹에 추가
    posts.forEach((post) => {
        if (!post.tags || post.tags.length === 0) {
            // 태그가 없는 포스트는 "미분류"로 그룹화
            if (!grouped["미분류"]) {
                grouped["미분류"] = [];
            }
            grouped["미분류"].push(post);
        } else {
            post.tags.forEach((tag) => {
                if (!grouped[tag]) {
                    grouped[tag] = [];
                }
                grouped[tag].push(post);
            });
        }
    });

    // 각 그룹 내에서 날짜 내림차순 정렬
    Object.keys(grouped).forEach((tag) => {
        grouped[tag].sort((a, b) =>
            a.date < b.date ? 1 : a.date > b.date ? -1 : 0
        );
    });

    return grouped;
}

/**
 * 그룹화된 포스트를 정렬된 배열로 변환
 * (포스트 개수 내림차순 → 태그명 알파벳 순)
 */
export function getSortedGroupEntries(
    grouped: Record<string, BlogPost[]>
): [string, BlogPost[]][] {
    return Object.entries(grouped).sort(([tagA, postsA], [tagB, postsB]) => {
        // 포스트 개수로 비교
        if (postsA.length !== postsB.length) {
            return postsB.length - postsA.length;
        }
        // 개수가 같으면 태그명 알파벳 순
        return tagA.localeCompare(tagB);
    });
}

/**
 * 각 태그별 포스트 개수 계산
 */
export function getTagCounts(posts: BlogPost[]): Record<string, number> {
    const counts: Record<string, number> = {};

    posts.forEach((post) => {
        post.tags?.forEach((tag) => {
            counts[tag] = (counts[tag] || 0) + 1;
        });
    });

    return counts;
}

/** 날짜순으로 정렬된 글을 월('YYYY-MM')별로 묶음 (입력 순서 유지) */
export function groupPostsByMonth(posts: BlogPost[]): { month: string; posts: BlogPost[] }[] {
    const groups: { month: string; posts: BlogPost[] }[] = [];
    for (const post of posts) {
        const month = post.date.slice(0, 7);
        const last = groups.at(-1);
        if (last?.month === month) last.posts.push(post);
        else groups.push({ month, posts: [post] });
    }
    return groups;
}
