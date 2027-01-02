import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import sharp from "sharp";
import { SITE_URL as root } from "../src/constants/site.ts";

const xml = fs.readFileSync("dist/sitemap.xml", "utf8");
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1].replace(/&amp;/g, "&"));
assert.equal(new Set(urls).size, urls.length, "duplicate sitemap URLs");
// 고정 숫자 대신 실제 콘텐츠 파일 수와 비교 — 글이 늘거나 줄어도 누락만 정확히 잡음
const postFiles = fs.readdirSync("src/content/posts").filter(file => file.endsWith(".md")).length
    + fs.readdirSync("src/content/organizingfiles").filter(file => file.endsWith(".html")).length;
const blogUrls = urls.filter(url => new URL(url).pathname.startsWith("/blog/"));
assert.equal(blogUrls.length, postFiles, "sitemap blog URLs must match content files");
assert.ok(urls.length > postFiles, "missing static/project pages");
for (const url of urls) {
    const pathname = decodeURIComponent(new URL(url).pathname);
    const file = path.join("dist", pathname, "index.html");
    const html = fs.readFileSync(file, "utf8");
    assert.ok(html.includes('<link rel="canonical" href="' + url + '">'), url + ": canonical");
    assert.ok(html.includes('property="og:url" content="' + url + '"'), url + ": OG URL");
    assert.match(html, /<meta name="description" content="[^"]+"/, url + ": description");
    assert.match(html, /<h1[^>]*>[^<]+/, url + ": visible static heading");
    assert.ok(html.includes('id="seo-content"'), url + ": static content");
    assert.ok(!html.includes("__SITE_URL__"), url + ": SITE_URL placeholder");
    const schema = JSON.parse(html.match(/<script id="seo-schema" type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/)[1]);
    assert.equal(schema["@context"], "https://schema.org");
    assert.ok(/<div id="root"><\/div>[\s\S]*id="boot-reload"[\s\S]*<main id="seo-content"[\s\S]*<\/main><link [^>]*><\/body>/.test(html), url + ": prerendered content must sit outside #root, after the refresh button");
    if (!pathname.startsWith("/blog/") && !pathname.startsWith("/projects/")) {
        assert.ok(html.includes('property="og:image" content="' + root + '/og/default.png"'), url + ": default OG image");
    }
    assert.match(html, /<\/main><link rel="stylesheet"[^>]*href="\/static\/font-[^"]+\.css"><\/body>/, url + ": font declarations load after the visible content");
    if (pathname === "/") assert.match(html, /<main id="seo-content" class="boot-page boot-main boot-home [\s\S]*<h1[\s\S]*home-window-shot/, "home first screen visible before the app loads");
    if (pathname.startsWith("/projects/")) assert.match(html, /<main id="seo-content" class="boot-page boot-main scrolls"><article[\s\S]*<h1>[\s\S]*project-gallery-item[\s\S]*srcSet=/i, url + ": project first screen visible before the app loads");
    if (pathname.startsWith("/blog/")) {
        // 앱 JS 를 받기 전에도 글이 보여야 함 (앱이 iframe 으로 여는 HTML 문서 글은 제외)
        const isHtmlPost = pathname.startsWith("/blog/html-");
        assert.equal(/<main id="seo-content" class="boot-page boot-article [\s\S]*<h1[\s\S]*<article/.test(html), !isHtmlPost, url + ": article visible before the app loads");
        const article = schema["@graph"].find(item => item["@type"] === "BlogPosting");
        assert.ok(article?.headline && article.author && article.mainEntityOfPage === url && article.dateModified, url + ": article schema");
        const ogImage = html.match(/property="og:image" content="([^"]+)"/)[1];
        assert.ok(ogImage.startsWith(root + "/og/posts/") && article.image === ogImage, url + ": per-post OG image");
        const metadata = await sharp(path.join("dist", new URL(ogImage).pathname)).metadata();
        assert.ok(metadata.format === "png" && metadata.width === 1200 && metadata.height === 630, url + ": OG image size");
    }
}
assert.ok(xml.includes("<lastmod>"), "sitemap lastmod");
const defaultOg = await sharp("dist/og/default.png").metadata();
assert.ok(defaultOg.format === "png" && defaultOg.width === 1200 && defaultOg.height === 630, "default OG image size");
const llms = fs.readFileSync("dist/llms.txt", "utf8");
assert.match(llms, /^# .+\n\n> .+/, "llms.txt header");
for (const section of ["## 프로젝트", "## 최신 블로그 글"]) assert.ok(llms.includes(section), "llms.txt " + section);
assert.ok(llms.includes("](" + root + "/blog/"), "llms.txt post links");
assert.ok(fs.existsSync("dist/pagefind/pagefind.js") && fs.readdirSync("dist/pagefind/index").length > 0, "blog search index (npm run build:search)");
assert.ok(fs.readFileSync("dist/robots.txt", "utf8").includes("Sitemap: " + root + "/sitemap.xml"), "robots.txt sitemap");
assert.ok(fs.readFileSync("dist/404.html", "utf8").includes('content="noindex, follow"'));
const { assets } = JSON.parse(fs.readFileSync("wrangler.jsonc", "utf8").replace(/^\s*\/\/.*$/gm, ""));
assert.equal(assets.html_handling, "drop-trailing-slash", "canonical URLs (no trailing slash) must not redirect");
assert.equal(assets.not_found_handling, "404-page", "unknown URLs must not become soft 404s");
assert.ok(assets.run_worker_first.includes("/api/*"), "API routes must reach the worker");
assert.ok(fs.readFileSync("dist/_headers", "utf8").includes("Content-Security-Policy:"), "security headers");
const sw = fs.readFileSync("dist/sw.js", "utf8");
assert.ok(!sw.includes('url:"static/post-body-') && !sw.includes('url:"static/searchPosts-'), "on-demand article payloads must not be precached");
const images = JSON.parse(fs.readFileSync("src/generated/images.json", "utf8"));
let originalBytes = 0, optimizedBytes = 0;
for (const [source, image] of Object.entries(images)) {
    const metadata = await sharp("public" + image.src).metadata();
    assert.equal(metadata.format, "webp", source);
    assert.ok(Math.abs(metadata.width / metadata.height - image.width / image.height) < .01, source + ": aspect ratio");
    for (const candidate of image.srcSet.split(", ")) assert.ok(fs.existsSync("public" + candidate.split(" ")[0]), source + ": srcset");
    originalBytes += fs.statSync("public" + source).size;
    optimizedBytes += fs.statSync("public" + image.src).size;
}
assert.ok(optimizedBytes < originalBytes * .3, "image budget");
const cssFiles = fs.readdirSync("dist/static").filter(file => file.endsWith(".css"));
const css = cssFiles.map(file => fs.readFileSync("dist/static/" + file, "utf8")).join("\n");
const entryCss = fs.readFileSync("dist/index.html", "utf8").match(/rel="stylesheet"[^>]*href="([^"]+)"/)[1];
assert.ok(!fs.readFileSync("dist" + entryCss, "utf8").includes("PretendardVariable.subset"), "font declarations must not block the first paint");
assert.ok(css.includes('unicode-range:') && css.includes('Pretendard Variable'), "self-hosted font subsets");
console.log(JSON.stringify({ pages: urls.length, images: Object.keys(images).length, originalImageBytes: originalBytes, optimizedImageBytes: optimizedBytes, seo: "passed", llms: "passed", fontSubsets: "passed" }));
