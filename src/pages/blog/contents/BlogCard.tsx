import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useState, useEffect, useMemo } from "react";
import { LuEye } from "react-icons/lu";
import type { BlogPost } from "../../../utils/loadPosts";
import { getListViewCount, peekListViewCounts } from "../../../utils/viewCounts";
import { getBodySnippet } from "../../../utils/fuseSearch";
import { HighlightedText } from "../../../components/aside/contents/search/HighlightedText";

// 첫 화면에 보이는 카드만 순서대로 등장 — 전체에 지연을 쌓으면 아래쪽 카드가 몇 초 동안 비어 보임
const STAGGERED_CARD_COUNT = 6;

interface BlogCardProps {
    p: BlogPost;
    searchQuery?: string;
    index?: number;
    /** 한 열로 훑어보는 목록 — 데스크톱에서 요약을 한 줄로 줄임 */
    compact?: boolean;
}

export const BlogCard = ({ p, searchQuery = "", index = 0, compact = false }: BlogCardProps) => {
    const { t } = useTranslation();
    const [viewCount, setViewCount] = useState<number | null>(() => peekListViewCounts()?.get(p.slug) ?? null);

    const prefersReducedMotion = useMemo(
        () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        []
    );

    // 정렬·필터로 index 가 바뀌어도 이미 보이는 카드가 다시 등장하지 않도록 mount 시점에 한 번만 결정
    const [animatesIn] = useState(() => !prefersReducedMotion && index < STAGGERED_CARD_COUNT);
    const [animStyle] = useState(() => (animatesIn ? { animationDelay: `${index * 0.05}s` } : undefined));

    useEffect(() => {
        getListViewCount(p.slug).then(setViewCount).catch(() => {});
    }, [p.slug]);

    // 검색어(2자 이상 단어) — 제목·요약·본문 스니펫 하이라이트와 스니펫 추출에 공통 사용
    const keywords = useMemo(
        () => searchQuery.trim().toLowerCase().split(/\s+/).filter(k => k.length >= 2),
        [searchQuery],
    );

    // 본문 스니펫: 검색어가 제목·요약에 없고 본문에만 있을 때 표시
    const bodySnippet = useMemo(() => (keywords.length ? getBodySnippet(p, keywords) : null), [p, keywords]);

    return (
        <li className={`list-none min-w-0${animatesIn ? " animate-fade-in-up" : ""}`} style={animStyle}>
            <Link
                to={`/blog/${p.slug}`}
                className="blog-entry group flex h-full flex-col border-line px-1 py-4 sm:px-3"
            >
                {/* 글 제목·요약은 UI 언어와 무관하게 한국어 (스크린리더 발음용 lang) */}
                <h3 lang="ko" className="text-[17px] sm:text-lg font-semibold leading-snug text-foreground group-hover:text-primary transition-colors">
                    <HighlightedText text={p.title} keywords={keywords} />
                </h3>

                {(p.summary || (p.type !== "html" && p.body)) && (
                    <p lang="ko" className={`mt-1.5 text-sm leading-relaxed text-muted ${compact ? "line-clamp-2 sm:line-clamp-1" : "line-clamp-2"}`}>
                        <HighlightedText text={p.summary ?? p.body} keywords={keywords} />
                    </p>
                )}

                {bodySnippet && (
                    <p lang="ko" className="mt-1.5 line-clamp-2 border-l-2 border-primary/50 pl-2 text-xs leading-relaxed text-muted">
                        <HighlightedText text={bodySnippet} keywords={keywords} />
                    </p>
                )}

                <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-2.5 text-xs text-muted">
                    <time dateTime={p.date} className="tabular-nums">{p.date || "No Date"}</time>
                    {p.readingTime && <span>{t("pages.blog.readingMinutes", { count: parseInt(p.readingTime, 10) })}</span>}
                    {p.category && <span>{p.category}</span>}
                    {p.type === "html" && <span>HTML</span>}
                    {viewCount !== null && viewCount > 0 && (
                        <span className="flex items-center gap-1 tabular-nums">
                            <LuEye aria-hidden="true" className="w-3 h-3" />
                            <span className="sr-only">{t("pages.blog.viewsLabel")}</span>
                            {viewCount.toLocaleString()}
                        </span>
                    )}
                </div>
            </Link>
        </li>
    );
};
