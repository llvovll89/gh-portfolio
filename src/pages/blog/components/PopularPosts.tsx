import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { LuEye } from "react-icons/lu";
import type { BlogPost } from "../../../utils/loadPosts";
import { topPostsByViews } from "../../../utils/popularPosts";
import { getListViewCounts, peekListViewCounts } from "../../../utils/viewCounts";

// 조회수가 몇 편에만 쌓였을 때는 순위가 의미 없으므로 숨김
const MIN_RANKED = 3;

/** 실제 조회수 기준 많이 읽은 글 — 처음 온 방문자에게 검증된 글부터 보여 줌 */
export const PopularPosts = ({ posts }: { posts: BlogPost[] }) => {
    const { t } = useTranslation();
    const [ranked, setRanked] = useState<{ post: BlogPost; views: number }[]>(() => {
        const counts = peekListViewCounts();
        return counts ? topPostsByViews(posts, counts) : [];
    });

    useEffect(() => {
        let active = true;
        getListViewCounts().then((counts) => active && setRanked(topPostsByViews(posts, counts))).catch(() => {});
        return () => {
            active = false;
        };
    }, [posts]);

    if (ranked.length < MIN_RANKED) return null;

    return (
        <section aria-labelledby="blog-popular-title" className="mb-6">
            <h2 id="blog-popular-title" className="mb-3 text-xl font-semibold text-foreground">{t("pages.blog.popular")}</h2>
            <ol className="border-t border-line">
                {ranked.map(({ post, views }, index) => (
                    <li key={post.slug}>
                        <Link to={`/blog/${post.slug}`} className="group grid min-h-12 grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-3 border-b border-line px-1 py-2">
                            <span aria-hidden="true" className="font-mono text-sm tabular-nums text-muted">{index + 1}</span>
                            <span lang="ko" className="truncate text-sm font-medium text-foreground transition-colors group-hover:text-primary">{post.title}</span>
                            <span className="flex items-center gap-1 text-xs tabular-nums text-muted">
                                <LuEye aria-hidden="true" className="h-3 w-3" />
                                <span className="sr-only">{t("pages.blog.viewsLabel")}</span>
                                {views.toLocaleString()}
                            </span>
                        </Link>
                    </li>
                ))}
            </ol>
        </section>
    );
};
