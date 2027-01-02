import { useUiText } from "../../hooks/useUiText";
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useSeoMeta } from "../../hooks/useSeoMeta";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import { BlogListSkeleton } from "./components/BlogCardSkeleton";
import { Aside } from "../../components/aside/Aside";
import { Contents } from "../../components/contents/Contents";
import { Header } from "../../components/header/Header";
import { PageHeader } from "../../components/pageHeader/PageHeader";
import { loadAllPosts } from "../../utils/loadAllPosts";
import { useBlogSearch } from "../../hooks/useBlogSearch";
import { BlogCard } from "./contents/BlogCard";
import { PopularPosts } from "./components/PopularPosts";
import { BlogFilterBar } from "./components/BlogFilterBar";
import { useTranslation } from "react-i18next";
import { useThemeStyle } from "../../hooks/useThemeStyle";
import {
    extractAllCategories,
    extractAllTags,
    filterPosts,
    sortPosts,
    groupPostsByMonth,
    groupPostsByTag,
    getTagCounts,
} from "../../utils/blogFilters";

const BlogGroupedView = lazy(() =>
    import("./components/BlogGroupedView").then((m) => ({ default: m.BlogGroupedView })),
);

const ALL_POSTS = loadAllPosts();
// 개발과 무관한 공부 노트 — 기본 목록에서는 숨기고, 카테고리 선택·검색 시에만 노출
const NOTES_CATEGORY = "Notes";

const STORAGE_KEYS = {
    SORT_ORDER: "gh-portfolio:blog-sort-order",
    VIEW_MODE:  "gh-portfolio:blog-view-mode",
    // 글을 읽고 돌아왔을 때 스크롤 위치를 되살릴 수 있게 펼친 개수를 방문 동안 기억
    VISIBLE_COUNT: "gh-portfolio:blog-visible-count",
} as const;

const PAGE_SIZE = 20;
const readVisibleCount = () => {
    try { return Math.max(PAGE_SIZE, Number(sessionStorage.getItem(STORAGE_KEYS.VISIBLE_COUNT)) || 0); } catch { return PAGE_SIZE; }
};

export const Blog = () => {
    const uiText = useUiText();
    const { t, i18n } = useTranslation();
    const { isDark } = useThemeStyle();
    const blogTheme = isDark ? "dark" : "light";
    const allPosts = ALL_POSTS;
    const [searchParams, setSearchParams] = useSearchParams();

    useSeoMeta({
        title: uiText("블로그"),
        description: t("pages.blog.seoDescription", { count: allPosts.length }),
        url: '/blog',
    });

    // ── URL ↔ 필터 상태 동기화 ──────────────────────────────
    // 검색어: URL ?q= 에서 초기화
    const [searchQuery, setSearchQuery] = useState(() => searchParams.get("q") ?? "");
    const [debouncedQuery, setDebouncedQuery] = useState(() => searchParams.get("q") ?? "");

    // 태그: URL ?tags= 에서 초기화
    const [selectedTags, setSelectedTags] = useState<string[]>(() => {
        const raw = searchParams.get("tags");
        return raw ? raw.split(",").filter(Boolean) : [];
    });
    const [selectedCategory, setSelectedCategory] = useState(() => searchParams.get("category") ?? "");

    // 뷰 설정은 URL 불필요 — localStorage 유지
    const [sortOrder, setSortOrder] = useLocalStorage<"asc" | "desc">(STORAGE_KEYS.SORT_ORDER, "desc");
    const [viewMode, setViewMode] = useLocalStorage<"list" | "grouped" | "grid">(STORAGE_KEYS.VIEW_MODE, "list");

    // 상태 변경 → URL 동기화 (replace: history stack 오염 방지)
    useEffect(() => {
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            if (debouncedQuery) next.set("q", debouncedQuery);
            else next.delete("q");
            if (selectedTags.length > 0) next.set("tags", selectedTags.join(","));
            else next.delete("tags");
            if (selectedCategory) next.set("category", selectedCategory);
            else next.delete("category");
            return next;
        }, { replace: true });
    }, [debouncedQuery, selectedTags, selectedCategory, setSearchParams]);

    // ── 필터링 / 정렬 ────────────────────────────────────────
    const fullText = useBlogSearch(debouncedQuery);
    const availableTags = useMemo(() => extractAllTags(allPosts), [allPosts]);
    const availableCategories = useMemo(() => extractAllCategories(allPosts), [allPosts]);
    const tagCounts = useMemo(() => getTagCounts(allPosts), [allPosts]);

    const filteredPosts = useMemo(
        // 색인 검색 결과는 이미 검색어로 걸러지고 정렬돼 있으므로 카테고리·태그만 적용
        () => filterPosts(fullText.posts, fullText.ranked ? "" : debouncedQuery, selectedTags, selectedCategory),
        [fullText.posts, fullText.ranked, debouncedQuery, selectedTags, selectedCategory],
    );

    const isDefaultView = !debouncedQuery.trim() && !selectedCategory && selectedTags.length === 0;

    const featuredPosts = useMemo(
        // 그룹 보기는 태그별 탐색이 목적이므로 대표 글을 따로 빼지 않음
        () => (isDefaultView && viewMode !== "grouped"
            ? sortPosts(allPosts.filter(post => post.featured && post.category !== NOTES_CATEGORY), sortOrder)
            : []),
        [allPosts, isDefaultView, sortOrder, viewMode],
    );

    const sortedPosts = useMemo(() => {
        if (debouncedQuery.trim()) return filteredPosts;
        // 기본 화면: Notes 와 상단에 고정된 대표 글은 일반 목록에서 제외
        const featuredSlugs = new Set(featuredPosts.map(post => post.slug));
        const visible = isDefaultView
            ? filteredPosts.filter(post => post.category !== NOTES_CATEGORY && !featuredSlugs.has(post.slug))
            : filteredPosts;
        return sortPosts(visible, sortOrder);
    }, [filteredPosts, sortOrder, debouncedQuery, isDefaultView, featuredPosts]);

    const [visibleCount, setVisibleCount] = useState(readVisibleCount);
    const listRef = useRef<HTMLDivElement>(null);
    const visiblePosts = useMemo(() => sortedPosts.slice(0, visibleCount), [sortedPosts, visibleCount]);
    const remaining = sortedPosts.length - visiblePosts.length;
    const monthFormat = new Intl.DateTimeFormat(i18n.language, { year: "numeric", month: "long" });

    const showMore = () => {
        const next = visibleCount + PAGE_SIZE;
        setVisibleCount(next);
        try { sessionStorage.setItem(STORAGE_KEYS.VISIBLE_COUNT, String(next)); } catch { /* 저장 불가 환경은 처음 개수로 시작 */ }
        // 마지막에는 버튼이 사라지므로 키보드 초점을 새로 나온 첫 글로 옮김
        requestAnimationFrame(() => listRef.current?.querySelectorAll<HTMLElement>(".blog-entry")[visibleCount]?.focus({ preventScroll: true }));
    };

    const groupedPosts = useMemo(
        () => (viewMode === "grouped" ? groupPostsByTag(sortedPosts) : {}),
        [sortedPosts, viewMode],
    );

    return (
        <>
            <Header />
            <Aside />
            <Contents>
                <div data-blog-theme={blogTheme} style={{ colorScheme: blogTheme }} className="blog-page mx-auto w-full max-w-7xl px-2 pb-8 md:px-6">
                    <div className="mb-6">
                        <PageHeader title={t("pages.blog.posts")} description={t("pages.blog.intro")} />

                        <BlogFilterBar
                            searchQuery={searchQuery}
                            onSearchChange={setSearchQuery}
                            onDebouncedSearchChange={setDebouncedQuery}
                            selectedTags={selectedTags}
                            onTagsChange={setSelectedTags}
                            selectedCategory={selectedCategory}
                            onCategoryChange={setSelectedCategory}
                            sortOrder={sortOrder}
                            onSortChange={setSortOrder}
                            viewMode={viewMode}
                            onViewModeChange={setViewMode}
                            availableTags={availableTags}
                            availableCategories={availableCategories}
                            tagCounts={tagCounts}
                            totalPosts={allPosts.length}
                            filteredCount={sortedPosts.length + featuredPosts.length}
                            hiddenNotesCount={isDefaultView ? allPosts.filter(post => post.category === NOTES_CATEGORY).length : 0}
                        />
                    </div>

                    <div aria-busy={fullText.loading}>
                        {fullText.loading && <p className="mb-3 text-sm text-muted" role="status">{t("pages.blog.searching")}</p>}
                        {fullText.error && <p className="mb-3 text-sm text-muted" role="alert">{t("pages.blog.searchError")} <button type="button" className="underline" onClick={fullText.retry}>{t("pages.blog.retry")}</button></p>}
                        {allPosts.length === 0 ? (
                            <p className="text-muted blog-dark:text-muted">
                                {t("pages.blog.noPosts")}{" "}
                                {t("pages.blog.addPostsHint")}{" "}
                                <span className="font-mono">src/content/posts</span>{" "}
                                <span className="font-mono">.md</span>.
                            </p>
                        ) : fullText.loading ? (
                            <BlogListSkeleton />
                        ) : sortedPosts.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-16 gap-4 text-center">
                                <div className="w-12 h-12 rounded-full bg-panel flex items-center justify-center text-2xl">
                                    🔍
                                </div>
                                <div>
                                    <p className="text-base font-medium text-muted mb-1">
                                        {t("pages.blog.noResults")}
                                    </p>
                                    <p className="text-sm text-muted">
                                        {t("pages.blog.noResultsHint")}
                                    </p>
                                </div>
                                <button
                                    onClick={() => {
                                        setSearchQuery("");
                                        setDebouncedQuery("");
                                        setSelectedTags([]);
                                        setSelectedCategory("");
                                    }}
                                    className="px-4 py-2 rounded-lg text-sm font-medium bg-primary/10 border border-primary/30 text-primary hover:bg-primary/20 transition-colors"
                                >
                                    {t("pages.blog.filter.resetFilters")}
                                </button>
                            </div>
                        ) : (
                            <>
                            {featuredPosts.length > 0 && (
                                <section aria-labelledby="blog-featured-title" className="mb-6">
                                    <h2 id="blog-featured-title" className="mb-3 text-xl font-semibold text-foreground">{t("pages.blog.featured")}</h2>
                                    <ul className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-3">
                                        {featuredPosts.map((p, i) => <BlogCard key={p.slug} p={p} searchQuery="" index={i} />)}
                                    </ul>
                                </section>
                            )}
                            {isDefaultView && viewMode !== "grouped" && <PopularPosts posts={allPosts} />}
                            {featuredPosts.length > 0 && <h2 className="mb-3 text-xl font-semibold text-foreground">{t("pages.blog.allPosts")}</h2>}
                            <div ref={listRef}>
                            {viewMode === "list" ? (isDefaultView ? groupPostsByMonth(visiblePosts).map(({ month, posts }) => (
                                <section key={month} className="blog-month" aria-labelledby={`blog-month-${month}`}>
                                    <h3 id={`blog-month-${month}`}>{/^\d{4}-\d{2}$/.test(month) ? monthFormat.format(new Date(`${month}-01T00:00:00`)) : uiText("날짜 없음")}</h3>
                                    <ul>{posts.map(p => <BlogCard key={p.slug} p={p} index={visiblePosts.indexOf(p)} compact />)}</ul>
                                </section>
                            )) : (
                            <ul className="flex flex-col">
                                {visiblePosts.map((p, i) => <BlogCard key={p.slug} p={p} searchQuery={debouncedQuery} index={i} />)}
                            </ul>
                        )) : viewMode === "grid" ? (
                            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6">
                                {visiblePosts.map((p, i) => <BlogCard key={p.slug} p={p} searchQuery={debouncedQuery} index={i} />)}
                            </ul>
                        ) : (
                            <div className="pb-4">
                                <Suspense fallback={<BlogListSkeleton />}>
                                    <BlogGroupedView posts={groupedPosts} />
                                </Suspense>
                            </div>
                            )}
                            </div>
                            {viewMode !== "grouped" && remaining > 0 && (
                                <button type="button" onClick={showMore} className="workbench-button mt-6 w-full">
                                    {t("pages.blog.showMore", { count: Math.min(PAGE_SIZE, remaining), remaining })}
                                </button>
                            )}
                            </>
                        )}
                    </div>
                </div>
            </Contents>
        </>
    );
};
