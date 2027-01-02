import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { test } from "node:test";
import assert from "node:assert/strict";
import ts from "typescript";

const require = createRequire(import.meta.url);
const cache = new Map();
function loadTypeScript(file) {
    const absolute = resolve(file);
    if (cache.has(absolute)) return cache.get(absolute);
    const source = ts.transpileModule(readFileSync(absolute, "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    }).outputText;
    const exports = {};
    cache.set(absolute, exports);
    const localRequire = name => name.startsWith(".")
        ? loadTypeScript(resolve(absolute, "..", name + ".ts")) : require(name);
    new Function("require", "exports", source)(localRequire, exports);
    return exports;
}

const { parseToc, slugifyHeading, stripManualToc } = loadTypeScript("src/utils/parseToc.ts");
const { sortPosts, filterPosts, extractAllCategories, getTagCounts, groupPostsByMonth } = loadTypeScript("src/utils/blogFilters.ts");
const { getCliSuggestions, runCliCommand } = loadTypeScript("src/utils/runCliCommand.ts");
const { parseMarkdownPost, parseHtmlPost, validatePost } = loadTypeScript("src/utils/postMetadata.ts");

test("TOC ignores headings inside fenced code blocks and numbers duplicates like the renderer", () => {
    const md = [
        "## 설치",
        "```bash",
        "## 이건 주석",
        "```",
        "### 옵션",
        "~~~~",
        "### 가짜",
        "```",
        "~~~~",
        "## 설치",
    ].join("\n");
    assert.deepEqual(parseToc(md), [
        { id: "설치", text: "설치", level: 2 },
        { id: "옵션", text: "옵션", level: 3 },
        { id: "설치-2", text: "설치", level: 2 },
    ]);
    assert.equal(slugifyHeading("  React 19 — 새 훅!  "), "react-19-새-훅");
});

test("TOC shows headings without inline markdown marks", () => {
    const [code] = parseToc("## 의존성 (`build.gradle`)");
    const [link] = parseToc("### [공식 **문서**](https://example.com/a)");
    assert.deepEqual([code.text, link.text], ["의존성 (build.gradle)", "공식 문서"]);
    assert.equal(code.id, "의존성-buildgradle");
});

test("every post's TOC ids are unique", () => {
    for (const file of require("node:fs").readdirSync("src/content/posts")) {
        const raw = readFileSync("src/content/posts/" + file, "utf8").replace(/\r\n/g, "\n");
        const ids = parseToc(raw).map(item => item.id);
        assert.equal(new Set(ids).size, ids.length, file);
    }
});

const posts = [
    { slug: "a", title: "React 훅", date: "2026-01-02", tags: ["react", "hooks"], category: "Frontend", body: "", readingTime: "" },
    { slug: "b", title: "Spring JPA", date: "2026-03-01", tags: ["spring"], category: "Backend", body: "", readingTime: "" },
    { slug: "c", title: "React 19", date: "2026-02-01", tags: ["react"], category: "Frontend", body: "", readingTime: "" },
];

test("blog filters sort by date, filter by category and AND-ed tags", () => {
    assert.deepEqual(sortPosts(posts, "desc").map(p => p.slug), ["b", "c", "a"]);
    assert.deepEqual(sortPosts(posts, "asc").map(p => p.slug), ["a", "c", "b"]);
    assert.deepEqual(filterPosts(posts, "", [], "Frontend").map(p => p.slug), ["a", "c"]);
    assert.deepEqual(filterPosts(posts, "", ["react", "hooks"], "").map(p => p.slug), ["a"]);
    assert.deepEqual(extractAllCategories(posts), ["Backend", "Frontend"]);
    assert.equal(getTagCounts(posts).react, 2);
});

test("CLI suggests commands and handles unknown input", () => {
    assert.ok(getCliSuggestions("h").includes("help"));
    assert.ok(!getCliSuggestions("a").includes("ask"), "ask command was removed");
    assert.deepEqual(getCliSuggestions("git st"), ["git status"]);
    assert.doesNotMatch(runCliCommand("help"), /ask <질문>/);
    assert.equal(runCliCommand("   "), "");
});

test("frontmatter category and featured flags are parsed", () => {
    const post = parseMarkdownPost("x/2026-01-01-sample.md", "---\ntitle: Sample\ndate: 2026-01-01\ncategory: Notes\nfeatured: true\n---\nbody");
    assert.equal(post.category, "Notes");
    assert.equal(post.featured, true);
    assert.equal(parseMarkdownPost("y.md", "---\ntitle: T\n---\nb").featured, undefined);
});

test("frontmatter tags accept quoted arrays, bare comma lists, and YAML block lists", () => {
    const tags = fm => parseMarkdownPost("x.md", "---\ntitle: T\n" + fm + "\n---\nb").tags;
    assert.deepEqual(tags('tags: ["React", \'TS\']'), ["React", "TS"]);
    assert.deepEqual(tags("tags: React, TS"), ["React", "TS"]);
    assert.deepEqual(tags("tags:\n  - React\n  - \"TS\""), ["React", "TS"]);
    assert.deepEqual(tags("tags: []"), []);
    // 빈 값은 문자열로 남아 자동 요약 대상이 됨
    assert.equal(parseMarkdownPost("x.md", "---\ntitle: T\nsummary:\n---\nhello body").summary, "hello body");
    assert.equal(parseMarkdownPost("x.md", "---\ntitle: T\nfeatured: True\n---\nb").featured, true);
});

test("validatePost rejects missing titles, malformed dates, and unknown categories", () => {
    const md = fm => { const raw = "---\n" + fm + "\n---\nb"; return validatePost(parseMarkdownPost("2026-01-01-x.md", raw), raw); };
    assert.deepEqual(md("title: T\ndate: 2026-01-01\ncategory: Notes"), []);
    assert.equal(md("date: 2026-01-01\ncategory: Notes").length, 1);
    assert.equal(md("title: T\ndate: 2026/01/01\ncategory: Notes").length, 1);
    assert.equal(md("title: T\ndate: 2026-01-01").length, 1);
    assert.equal(md("title: T\ndate: 2026-01-01\ncategory: notes").length, 1);
    const html = '<title>H</title><meta name="date" content="2026-01-01">';
    assert.deepEqual(validatePost(parseHtmlPost("2026-01-01-h.html", html), html), [], "HTML 글은 category 없이도 허용");
});

const { getRelatedPosts } = loadTypeScript("src/utils/relatedPosts.ts");

test("related posts rank by shared tags, keep Notes out of dev posts, and skip unrelated ones", () => {
    const base = { body: "", readingTime: "", summary: "" };
    const current = { ...base, slug: "cur", title: "C", date: "2026-05-01", tags: ["React", "TS"], category: "Frontend" };
    const pool = [
        current,
        { ...base, slug: "both", title: "B", date: "2026-01-01", tags: ["react", "ts"], category: "Backend" },
        { ...base, slug: "one-new", title: "O1", date: "2026-04-01", tags: ["React"], category: "Frontend" },
        { ...base, slug: "one-old", title: "O2", date: "2026-02-01", tags: ["TS"], category: "Frontend" },
        { ...base, slug: "notes", title: "N", date: "2026-06-01", tags: ["React", "TS"], category: "Notes" },
        { ...base, slug: "none", title: "X", date: "2026-06-02", tags: ["Spring"], category: "Backend" },
    ];
    assert.deepEqual(getRelatedPosts(current, pool).map(p => p.slug), ["both", "one-new", "one-old"]);
    assert.ok(!getRelatedPosts(current, pool, 10).some(p => p.slug === "notes" || p.slug === "none" || p.slug === "cur"));
    const notesPost = { ...current, slug: "n2", category: "Notes" };
    assert.ok(getRelatedPosts(notesPost, pool, 10).some(p => p.slug === "notes"), "Notes 글끼리는 연결");
});

const { scoreRoute } = loadTypeScript("src/components/aside/contents/search/searchUtils.ts");

test("sidebar search ranks only routes whose name matches the query", () => {
    assert.equal(scoreRoute("home", ["zzzz"], "zzzz", { "/": 20 }, "/"), 0, "길이·빈도 보너스만으로 통과하면 안 됨");
    assert.equal(scoreRoute("blog", ["react"], "react", {}, "/blog"), 0);
    assert.ok(scoreRoute("blog", ["bl"], "bl", {}, "/blog") > 0);
    assert.ok(scoreRoute("projects", ["proj"], "proj", {}, "/projects") > scoreRoute("profile", ["proj"], "proj", {}, "/profile"));
});

test("the hand-written contents list is hidden without touching the rest of the post", () => {
    assert.equal(stripManualToc("소개\n\n## 목차\n\n1. [가](#가)\n\n---\n\n## 가\n본문"), "소개\n\n\n## 가\n본문");
    assert.equal(stripManualToc("## 목차\n- 가\n## 가\n본문"), "## 가\n본문");
    const code = "```md\n## 목차\n- 가\n```\n## 가";
    assert.equal(stripManualToc(code), code);
    assert.equal(stripManualToc("## 목차 만들기\n본문"), "## 목차 만들기\n본문");
});

test("posts are grouped by month in the given order", () => {
    const posts = ["2026-07-02", "2026-07-01", "2026-06-18"].map(date => ({ date }));
    assert.deepEqual(groupPostsByMonth(posts).map(group => [group.month, group.posts.length]), [["2026-07", 2], ["2026-06", 1]]);
});
