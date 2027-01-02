import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import assert from "node:assert/strict";
import ts from "typescript";

function loadTypeScript(file) {
    const source = ts.transpileModule(readFileSync(resolve(file), "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    const exports = {};
    new Function("exports", "require", source)(exports, () => ({}));
    return exports;
}

const { getSeries } = loadTypeScript("src/utils/series.ts");
const { topPostsByViews } = loadTypeScript("src/utils/popularPosts.ts");
const post = (slug, date, extra = {}) => ({ slug, date, title: slug, body: "", readingTime: "1", ...extra });

test("series orders by seriesOrder, then date, and ignores single-post series", () => {
    const posts = [
        post("c", "2026-03-03", { series: "S", seriesOrder: 3 }),
        post("a", "2026-03-03", { series: "S", seriesOrder: 1 }),
        post("b", "2026-03-03", { series: "S", seriesOrder: 2 }),
        post("late", "2026-05-04", { series: "S" }),
        post("solo", "2026-01-01", { series: "Only" }),
        post("none", "2026-01-01"),
    ];
    const series = getSeries(posts[2], posts);
    assert.deepEqual(series.posts.map((p) => p.slug), ["a", "b", "c", "late"]);
    assert.equal(series.index, 1);
    assert.equal(getSeries(posts[4], posts), null);
    assert.equal(getSeries(posts[5], posts), null);
});

test("popular posts rank by views, skip Notes and unread posts", () => {
    const posts = [post("a", "2026-01-01"), post("b", "2026-02-01"), post("n", "2026-03-01", { category: "Notes" }), post("z", "2026-03-01"), post("c", "2026-03-01")];
    const counts = new Map([["a", 10], ["b", 30], ["n", 99], ["c", 10]]);
    assert.deepEqual(topPostsByViews(posts, counts).map(({ post, views }) => [post.slug, views]), [["b", 30], ["c", 10], ["a", 10]]);
});

const { mergeSearchResults } = loadTypeScript("src/utils/searchRanking.ts");

test("search merges metadata matches first, then body hits in index order, with excerpts as body", () => {
    const posts = [
        post("zustand", "2026-03-03", { title: "Zustand 정리", tags: ["상태관리"], summary: "v5 사용법" }),
        post("title-hit", "2026-01-01", { title: "상태관리 패턴", summary: "" }),
        post("body-a", "2026-02-01", { title: "A", summary: "" }),
        post("body-b", "2026-02-02", { title: "B", summary: "" }),
        post("none", "2026-02-03", { title: "C", summary: "" }),
    ];
    const merged = mergeSearchResults(posts, " 상태관리 ", [{ slug: "body-b", excerpt: "…상태관리 라이브러리…" }, { slug: "zustand", excerpt: "본문" }, { slug: "body-a", excerpt: "x" }]);
    assert.deepEqual(merged.map((p) => p.slug), ["title-hit", "zustand", "body-b", "body-a"]);
    assert.equal(merged.find((p) => p.slug === "body-b").body, "…상태관리 라이브러리…");
    assert.equal(merged.find((p) => p.slug === "title-hit").body, "");
    assert.equal(mergeSearchResults(posts, "  ", []).length, posts.length);
    // 여러 단어는 제목·태그·요약을 합쳐 모든 단어가 있어야 메타데이터 일치
    assert.deepEqual(mergeSearchResults(posts, "zustand 상태관리", []).map((p) => p.slug), ["zustand"]);
});
