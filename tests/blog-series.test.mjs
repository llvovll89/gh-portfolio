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
