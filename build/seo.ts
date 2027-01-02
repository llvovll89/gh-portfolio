import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import sharp from "sharp";
import type { Plugin, Rolldown } from "vite";
import { projects, type Project } from "../src/pages/projects/projectData";
import { featureImage, showcaseImage } from "../src/pages/projects/common/previewImage";
import i18next from "i18next";
import { I18nextProvider } from "react-i18next";
import { StaticRouter } from "react-router-dom";
import { ProjectHero } from "../src/pages/projects/common/ProjectHero";
import type { IconType } from "react-icons";
import { LuArrowUpRight, LuFileText, LuMail } from "react-icons/lu";
import images from "../src/generated/images.json";
import koLocale from "../src/i18n/locales/ko.json";
import enLocale from "../src/i18n/locales/en.json";
import jaLocale from "../src/i18n/locales/ja.json";
import { careers } from "../src/pages/profile/careerData";
import { parseMarkdownPost, parseHtmlPost, plainSummary, postOgImagePath, type BlogPost } from "../src/utils/postMetadata";
import { parseToc, slugifyHeading, stripManualToc } from "../src/utils/parseToc";
import { ARTICLE_CLASS, MARKDOWN_CLASS, MOBILE_TAG_LIMIT } from "../src/pages/blog/contents/markdownStyles";
import { personSchema } from "../src/utils/personSchema";
import { getSeries } from "../src/utils/series";
import { getRelatedPosts } from "../src/utils/relatedPosts";
import { SITE_URL, SITE_HOST } from "../src/constants/site";

export { SITE_URL };
export const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const LANGUAGES = ["ko", "en", "ja"] as const;
const locales = { ko: koLocale, en: enLocale, ja: jaLocale };
type Locale = (typeof locales)[typeof LANGUAGES[number]];

type HeadingProps = { node?: unknown; children?: React.ReactNode; className?: string };
const headingText = (children: React.ReactNode): string =>
    typeof children === "string" || typeof children === "number" ? String(children)
        : Array.isArray(children) ? children.map(headingText).join("")
            : children && typeof children === "object" && "props" in children ? headingText((children as { props: { children?: React.ReactNode } }).props.children) : "";

/** 본문을 클라이언트 MarkdownRender 와 같은 모양·같은 heading id(slugifyHeading + 중복 순번)로 그려, 앱을 받기 전에도 같은 글이 보이고 목차 앵커가 동작하게 함 */
function articleComponents() {
    const counts = new Map<string, number>();
    const styled = (tag: string, name: keyof typeof MARKDOWN_CLASS) => ({ node, className, ...rest }: HeadingProps) => {
        void node;
        return createElement(tag, { ...rest, className: className ? MARKDOWN_CLASS[name] + " " + className : MARKDOWN_CLASS[name] });
    };
    const heading = (tag: "h2" | "h3") => ({ node, children, ...rest }: HeadingProps) => {
        void node;
        const base = slugifyHeading(headingText(children));
        const count = (counts.get(base) ?? 0) + 1;
        counts.set(base, count);
        const id = (count > 1 ? base + "-" + count : base) || undefined;
        return createElement(tag, { id, ...rest, className: MARKDOWN_CLASS[tag] }, children);
    };
    // 글의 수동 목차는 GitHub 식 `--` 앵커를 쓰므로 heading id 와 같은 규칙으로 정규화 (footnote 등 이미 규칙에 맞는 앵커는 그대로)
    const a = ({ node, href, children, ...rest }: HeadingProps & { href?: string }) => {
        void node;
        const anchor = href?.startsWith("#") ? "#" + slugifyHeading(decodeURIComponent(href.slice(1))) : href;
        return createElement("a", { href: anchor, ...(anchor?.startsWith("#") ? {} : { target: "_blank", rel: "noreferrer" }), ...rest, className: MARKDOWN_CLASS.a }, children);
    };
    const pre = ({ children }: HeadingProps) => createElement("div", { className: MARKDOWN_CLASS.codeBlock },
        // 앱의 코드 상자(CodeBlock)와 같은 여백·글자 크기·줄 높이 — 앱으로 바뀔 때 아래 글이 밀리지 않게 함
        createElement("pre", { tabIndex: 0, className: "bg-inset p-4 overflow-x-auto text-[clamp(0.85rem,1.5vw,0.95rem)] leading-normal" }, createElement("code", null, headingText(children).replace(/\n$/, ""))));
    const table = (props: HeadingProps) => createElement("div", { className: MARKDOWN_CLASS.tableWrap }, styled("table", "table")(props));
    return {
        h1: styled("h2", "h1"), h2: heading("h2"), h3: heading("h3"), a, pre, table,
        p: styled("p", "p"), ul: styled("ul", "ul"), ol: styled("ol", "ol"), li: styled("li", "li"), blockquote: styled("blockquote", "blockquote"),
        code: styled("code", "code"), hr: styled("hr", "hr"), img: styled("img", "img"), th: styled("th", "th"), td: styled("td", "td"),
    };
}

const absolute = (pathname: string) => new URL(pathname, SITE_URL).href;
const json = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");
const author = personSchema;

const isDate = (value?: string) => !!value && /^\d{4}-\d{2}-\d{2}/.test(value);
const postModified = (post: BlogPost) => isDate(post.updated) ? post.updated : isDate(post.date) ? post.date : undefined;

interface Page {
    pathname: string;
    title: string;
    description: string;
    content: string;
    schema?: Record<string, unknown>;
    article?: BlogPost;
    lastmod?: string;
}

const OG_FONT_DIR = path.resolve("node_modules/pretendard/dist/public/static");
const pangoText = (value: string) => escapeHtml(value).replace(/&#39;/g, "&apos;");

// 텍스트는 Pango(fontfile 지정)로 렌더링 — 빌드 서버(Linux)에 한글 시스템 폰트가 없어도 Pretendard로 그려짐
async function renderOgImage(post: BlogPost, file: string) {
    const text = async (markup: string, weight: "Bold" | "Medium", size: number, width: number) => {
        const { data, info } = await sharp({ text: { text: markup, font: "Pretendard " + weight + " " + size, fontfile: path.join(OG_FONT_DIR, "Pretendard-" + weight + ".otf"), width, rgba: true, wrap: "word", spacing: Math.round(size * .28) } }).png().toBuffer({ resolveWithObject: true });
        return { data, width: info.width, height: info.height };
    };
    const title = post.title.length > 90 ? post.title.slice(0, 88) + "…" : post.title;
    let heading = await text('<span foreground="#f3f6fa">' + pangoText(title) + '</span>', "Bold", 68, 1040);
    for (const size of [56, 46]) {
        if (heading.height <= 270) break;
        heading = await text('<span foreground="#f3f6fa">' + pangoText(title) + '</span>', "Bold", size, 1040);
    }
    // 날짜·태그는 한 줄에 들어갈 때까지 태그 수를 줄임
    let footer: Awaited<ReturnType<typeof text>> | undefined;
    for (let count = Math.min(4, post.tags?.length ?? 0); count >= 0; count--) {
        const meta = [post.date, ...(post.tags ?? []).slice(0, count).map(tag => "#" + tag)].filter(Boolean).join("   ");
        footer = meta ? await text('<span foreground="#a4aab3">' + pangoText(meta) + '</span>', "Medium", 28, 720) : undefined;
        if (!footer || footer.height <= 48) break;
    }
    const site = await text('<span foreground="#75b8e8">' + SITE_HOST + '</span>', "Medium", 28, 400);
    const label = await text('<span foreground="#75b8e8">GH · Tech Blog</span>', "Bold", 26, 400);
    const background = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#181b20"/><stop offset="1" stop-color="#0c0b10"/></linearGradient></defs><rect width="1200" height="630" fill="url(#g)"/><rect x="0" y="0" width="12" height="630" fill="#75b8e8"/><rect x="80" y="500" width="1040" height="1" fill="#ffffff" fill-opacity=".15"/></svg>');
    await sharp(background).composite([
        { input: label.data, left: 80, top: 72 },
        { input: heading.data, left: 80, top: 132 + Math.max(0, Math.round((300 - heading.height) / 2)) },
        ...(footer ? [{ input: footer.data, left: 80, top: 540 }] : []),
        { input: site.data, left: 1120 - site.width, top: 540 },
    ]).png({ compressionLevel: 9, palette: true }).toFile(file);
}

// 사이트 기본 OG 이미지(1200×630 PNG) — 글 OG 와 같은 디자인 언어로 빌드 시 생성
export const DEFAULT_OG_IMAGE_PATH = "/og/default.png";
async function renderDefaultOgImage(file: string) {
    const text = async (markup: string, weight: "Bold" | "Medium", size: number, width: number) => {
        const { data, info } = await sharp({ text: { text: markup, font: "Pretendard " + weight + " " + size, fontfile: path.join(OG_FONT_DIR, "Pretendard-" + weight + ".otf"), width, rgba: true, wrap: "word", spacing: Math.round(size * .28) } }).png().toBuffer({ resolveWithObject: true });
        return { data, width: info.width, height: info.height };
    };
    const label = await text('<span foreground="#75b8e8">GH · Portfolio</span>', "Bold", 26, 400);
    const name = await text('<span foreground="#f3f6fa">김건호</span><span foreground="#a4aab3">  Geonho Kim</span>', "Bold", 84, 1040);
    const role = await text('<span foreground="#dfe4ea">Full-stack Web Developer</span>', "Medium", 40, 1040);
    const stack = await text('<span foreground="#a4aab3">React · TypeScript · Spring Boot · PostgreSQL</span>', "Medium", 30, 1040);
    const site = await text('<span foreground="#75b8e8">' + SITE_HOST + '</span>', "Medium", 28, 400);
    const background = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#181b20"/><stop offset="1" stop-color="#0c0b10"/></linearGradient></defs><rect width="1200" height="630" fill="url(#g)"/><rect x="0" y="0" width="12" height="630" fill="#75b8e8"/><rect x="80" y="500" width="1040" height="1" fill="#ffffff" fill-opacity=".15"/></svg>');
    await sharp(background).composite([
        { input: label.data, left: 80, top: 72 },
        { input: name.data, left: 80, top: 200 },
        { input: role.data, left: 80, top: 200 + name.height + 24 },
        { input: stack.data, left: 80, top: 200 + name.height + 24 + role.height + 18 },
        { input: site.data, left: 1120 - site.width, top: 540 },
    ]).png({ compressionLevel: 9, palette: true }).toFile(file);
}

/** 페이지 경로 → 화면 컴포넌트 파일 (src/routes/route.ts 의 lazy import 와 같은 대상) */
const ROUTE_MODULES: Record<string, string> = {
    "/": "src/pages/default/Default.tsx",
    "/projects": "src/pages/projects/Projects.tsx",
    "/blog": "src/pages/blog/Blog.tsx",
    "/profile": "src/pages/profile/Profile.tsx",
    "/resume": "src/pages/resume/Resume.tsx",
    "/contact": "src/pages/contact/Contact.tsx",
    "/uses": "src/pages/uses/Uses.tsx",
    "/now": "src/pages/now/Now.tsx",
    "/changelog": "src/pages/changelog/Changelog.tsx",
};
const routeModule = (pathname: string) =>
    pathname.startsWith("/blog/") ? "src/pages/blog/contents/Detail.tsx"
        : pathname.startsWith("/projects/") ? "src/pages/projects/ProjectDetail.tsx"
            : ROUTE_MODULES[pathname] ?? "(ROUTE_MODULES 에 없는 경로) " + pathname;

/**
 * 화면 JS 는 앱이 실행된 뒤에야 발견돼 왕복이 한두 번 더 생기므로, 그 화면이 쓰는 청크를 HTML 에서 바로 받게 함.
 * 첫 표시를 만드는 앱 본체보다 먼저 받지 않도록 우선순위는 낮춤. 대상 청크를 못 찾으면 조용히 느려지지 않도록 빌드를 실패시킴
 */
function modulePreloads(bundle: Rolldown.OutputBundle, modules: string[], template: string) {
    const chunks = Object.values(bundle).filter(item => item.type === "chunk");
    const files = new Set<string>();
    const visit = (file: string) => {
        const chunk = bundle[file];
        if (files.has(file) || chunk?.type !== "chunk") return;
        files.add(file);
        chunk.imports.forEach(visit);
    };
    for (const module of modules) {
        const chunk = chunks.find(item => item.moduleIds.some(id => id.replace(/\\/g, "/").endsWith("/" + module)));
        if (!chunk) throw new Error("modulepreload 대상 청크를 찾을 수 없음: " + module);
        visit(chunk.fileName);
    }
    return [...files].filter(file => !template.includes('"/' + file + '"')).map(file => '<link rel="modulepreload" fetchpriority="low" crossorigin href="/' + file + '">').join("");
}

const featuredProjects = projects.filter(project => project.featured).sort((a, b) => (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99));

/** 프로젝트 목록 첫 화면의 대표 이미지 — 글꼴 뒤로 밀리지 않게 HTML 에서 미리 받음 (대표 선정은 ProjectContentsCards 와 같은 규칙) */
function featuredImagePreload() {
    const { src, sizes } = featureImage(featuredProjects[0]);
    const asset = images[src as keyof typeof images];
    return '<link rel="preload" as="image" fetchpriority="low" imagesrcset="' + escapeHtml(asset.srcSet) + '" imagesizes="' + escapeHtml(sizes) + '">';
}

/** 글 상세 화면과 같은 시리즈·관련 글 링크 — 크롤러가 글에서 글로 이어 갈 수 있게 정적 HTML 에도 넣음. <nav> 는 본문 검색 색인(pagefind --exclude-selectors nav)에서 빠짐 */
function postNavigation(post: BlogPost, posts: BlogPost[]) {
    const list = (label: string, items: BlogPost[]) => items.length
        ? '<nav aria-label="' + label + '"><h2>' + label + '</h2><ul>' + items.map(item => '<li><a href="/blog/' + encodeURIComponent(item.slug) + '">' + escapeHtml(item.title) + '</a></li>').join("") + '</ul></nav>'
        : "";
    const inSeries = (getSeries(post, posts)?.posts ?? []).filter(item => item.slug !== post.slug);
    return list("시리즈", inSeries) + list("관련 글", getRelatedPosts(post, posts.filter(item => !inSeries.includes(item))));
}

/** 화면 언어에 맞는 문구만 보이게 세 언어를 함께 넣음 (index.html 의 .boot-text 규칙) */
const bootText = (label: (locale: Locale) => string) => LANGUAGES.map(language => '<span class="boot-text" lang="' + language + '">' + escapeHtml(label(locales[language])) + '</span>').join("");

/**
 * 글 상세 화면(Detail)의 첫 화면과 같은 구조 — 앱 JS 를 받는 동안 이 HTML 이 그대로 보이고, 앱이 준비되면 같은 자리에서 교체됨.
 * 앱이 있어야 동작하는 시리즈·목차·공유 버튼은 자리만 비워 둠. 머리 부분은 본문 검색 색인에서 제외
 */
function articleHtml(post: BlogPost, posts: BlogPost[]) {
    const tags = post.tags ?? [];
    const dot = '<span>•</span>';
    const meta = [
        '<time class="' + ARTICLE_CLASS.metaText + '" datetime="' + escapeHtml(post.date) + '">' + escapeHtml(post.date) + '</time>',
        ...(post.readingTime ? [dot, '<span class="' + ARTICLE_CLASS.metaText + '">' + bootText(locale => locale.pages.blog.readingMinutes.replace("{{count}}", String(parseInt(post.readingTime, 10)))) + '</span>'] : []),
        ...tags.map((tag, index) => '<span class="' + ARTICLE_CLASS.tag + (index >= MOBILE_TAG_LIMIT ? " hidden sm:inline" : "") + '">' + escapeHtml(tag) + '</span>'),
        ...(tags.length > MOBILE_TAG_LIMIT ? ['<span class="text-xs sm:hidden">' + bootText(locale => locale.pages.blog.moreTags.replace("{{count}}", String(tags.length - MOBILE_TAG_LIMIT))) + '</span>'] : []),
    ].join("");
    const series = getSeries(post, posts);
    const body = stripManualToc(post.body);
    const hasToc = parseToc(body).length > 0;
    return '<div data-pagefind-ignore class="' + ARTICLE_CLASS.back + '"><a class="workbench-button" href="/blog"><span aria-hidden="true" class="inline-block w-[1em]">←</span>' + bootText(locale => locale.routes.blog) + '</a></div>'
        + '<header class="' + ARTICLE_CLASS.header + '"><div class="' + ARTICLE_CLASS.titleRow + '"><h1 lang="ko" class="' + ARTICLE_CLASS.title + '">' + escapeHtml(post.title) + '</h1><span aria-hidden="true" class="w-17 shrink-0"></span></div>'
        + '<div data-pagefind-ignore class="' + ARTICLE_CLASS.meta + '">' + meta + '</div>'
        + (post.summary ? '<p data-pagefind-ignore lang="ko" class="' + ARTICLE_CLASS.summary + ' leading-7">' + escapeHtml(post.summary) + '</p>' : "") + '</header>'
        // 시리즈 상자는 모바일에서 접힌 채(제목 줄 44px), 데스크톱에서 펼친 채(글마다 40px) 시작
        + (series ? '<div aria-hidden="true" class="mb-6 mx-auto w-full max-w-275"><div class="' + ARTICLE_CLASS.series + '"><div class="h-11"></div><div class="hidden sm:block" style="height:' + (series.posts.length * 40 + 8) + 'px"></div></div></div>' : "")
        + (hasToc ? '<div aria-hidden="true" class="' + ARTICLE_CLASS.toc + '"><div class="h-11"></div></div>' : "")
        + '<div class="' + ARTICLE_CLASS.columns + '"><div class="' + ARTICLE_CLASS.body + '"><article lang="ko" class="' + MARKDOWN_CLASS.article + '">'
        + renderToStaticMarkup(createElement(ReactMarkdown, { remarkPlugins: [remarkGfm], components: articleComponents(), children: body }))
        + '</article>' + postNavigation(post, posts) + '</div>' + (hasToc ? '<div aria-hidden="true" class="hidden xl:block w-52 shrink-0"></div>' : "") + '</div>';
}

/**
 * 홈(MainContents·HomeShowcase)의 첫 화면과 같은 구조 — 앱 JS 를 받는 동안 그대로 보이고, 앱이 준비되면 같은 자리에서 교체됨.
 * 한국어 화면에서만 보이고(index.html), 다른 언어로 바꾼 방문자에게는 기존 로딩 표시가 나옴
 */
function homeHtml(extra: string) {
    const { home, profile } = koLocale.pages;
    const photo = images["/assets/images/kimgeonho/증명사진.png"];
    const career = careers.find(item => item.active);
    const status = career && home.status.replace("{{company}}", profile.personalHistory[career.company]);
    const [project] = featuredProjects;
    const { src, sizes } = showcaseImage(project);
    const shot = images[src as keyof typeof images];
    const button = (href: string, icon: IconType, label: string, primary = "") => '<a class="workbench-button' + primary + '" href="' + href + '">' + renderToStaticMarkup(createElement(icon, { "aria-hidden": true })) + ' ' + escapeHtml(label) + '</a>';
    return '<article class="portfolio-home"><section class="home-intro"><div class="home-byline"><img src="' + escapeHtml(photo.src) + '" alt="" width="40" height="40"><p>Geonho Kim' + (status ? ' <span>' + escapeHtml(status) + '</span>' : '') + '</p></div>'
        + '<h1>' + escapeHtml(home.headlineLine1) + ' <span>' + escapeHtml(home.headlineLine2) + '</span></h1>'
        + '<div class="home-lead"><p class="home-summary">' + escapeHtml(home.summary) + '</p><div class="home-actions">' + button("/contact", LuMail, home.getInTouch, " workbench-button-primary") + button("/resume", LuFileText, home.viewResume) + '</div></div></section>'
        // 탭은 앱이 있어야 바뀌므로 모양만 보여 줌
        + '<section class="home-window"><div class="home-window-tabs" aria-hidden="true">' + featuredProjects.map((item, index) => '<button type="button" tabindex="-1"' + (index === 0 ? ' aria-selected="true"' : '') + '>' + escapeHtml(item.title) + '</button>').join("") + '</div>'
        + '<div class="home-window-panel"><div class="home-window-shot"><img src="' + escapeHtml(shot.src) + '" srcset="' + escapeHtml(shot.srcSet) + '" sizes="' + escapeHtml(sizes) + '" alt="" width="' + shot.width + '" height="' + shot.height + '" fetchpriority="high"></div>'
        + '<div class="home-window-info"><h2><a href="/projects/' + project.slug + '">' + escapeHtml(project.title) + '</a></h2><p>' + escapeHtml(project.description) + '</p>' + (project.outcome ? '<p class="home-window-outcome">' + escapeHtml(project.outcome) + '</p>' : '') + '<p class="home-window-stack">' + escapeHtml(project.skills.slice(0, 4).join(", ")) + '</p>'
        + '<span class="home-window-more" aria-hidden="true">' + escapeHtml(koLocale.pages.projects.viewDetails) + ' ' + renderToStaticMarkup(createElement(LuArrowUpRight)) + '</span></div></div></section></article>'
        + '<div class="sr-only">' + extra + '</div>';
}

const i18n = i18next.createInstance();
void i18n.init({ lng: "ko", resources: { ko: { translation: koLocale } }, initAsync: false, interpolation: { escapeValue: false } });

/** 프로젝트 상세의 첫 화면 — 앱과 같은 컴포넌트로 그림. 나머지 내용은 검색 엔진·스크린리더용으로만 넣음 */
function projectHtml(project: Project, extra: string) {
    const content = (koLocale.projectContent as Record<string, Partial<Project>>)[project.slug];
    const hero = createElement(ProjectHero, { project: { ...project, ...content } });
    return '<article class="project-detail-page mx-auto w-full max-w-4xl px-2 pb-10 md:px-0">'
        + renderToStaticMarkup(createElement(I18nextProvider, { i18n }, createElement(StaticRouter, { location: "/projects/" + project.slug }, hero)))
        + '</article><div class="sr-only">' + extra + '</div>';
}

export function seoPages(): Plugin {
    return {
        name: "static-search-pages",
        apply: "build",
        transformIndexHtml: html => html.replaceAll("__SITE_URL__", SITE_URL),
        async writeBundle(_options, bundle) {
            const outDir = path.resolve("dist");
            const template = fs.readFileSync(path.join(outDir, "index.html"), "utf8");
            const { ko } = locales;
            // 글꼴 선언은 본문 맨 뒤에서 받음 — 미리 그린 첫 화면은 막지 않고, 앱은 이 파일을 기다렸다가 실행돼 글꼴이 늦게 바뀌며 화면이 밀리지 않음
            const fontCss = Object.keys(bundle).find(file => /^static\/font-[^/]+\.css$/.test(file));
            if (!fontCss) throw new Error("글꼴 CSS 를 찾을 수 없음");
            const fontLink = '<link rel="stylesheet" crossorigin fetchpriority="low" href="/' + fontCss + '">';
            const posts: BlogPost[] = [];
            const postSources = new Map<string, string>();
            for (const [dir, extension, parse] of [
                ["src/content/posts", ".md", parseMarkdownPost],
                ["src/content/organizingfiles", ".html", parseHtmlPost],
            ] as const) {
                for (const file of fs.readdirSync(dir).filter(file => file.endsWith(extension))) {
                    const post = parse(file, fs.readFileSync(path.join(dir, file), "utf8"));
                    posts.push(post);
                    postSources.set(post.slug, dir + "/" + file + "?raw");
                }
            }
            posts.sort((a,b) => b.date.localeCompare(a.date));
            const latestModified = posts.map(postModified).filter(Boolean).sort().pop();
            const projectLinks = projects.map(project => '<li><a href="/projects/' + project.slug + '">' + escapeHtml(project.title) + '</a><p>' + escapeHtml(project.description) + '</p></li>').join("");
            const blogLinks = posts.map(post => '<li><a href="/blog/' + encodeURIComponent(post.slug) + '">' + escapeHtml(post.title) + '</a><p>' + escapeHtml(post.summary ?? "") + '</p></li>').join("");
            const pages: Page[] = [
                { pathname: "/", title: "김건호 | 풀스택 웹 개발자 포트폴리오", description: ko.pages.home.summary, content: homeHtml('<h2>프로젝트</h2><ul>' + projectLinks + '</ul>'), schema: { "@type": "WebSite", name: "김건호 포트폴리오", url: SITE_URL, author }, lastmod: latestModified },
                { pathname: "/projects", title: "프로젝트 | 김건호", description: "김건호의 웹 프로젝트와 기술 선택, 담당 역할, 구현 경험을 소개합니다.", content: '<h1>프로젝트</h1><ul>' + projectLinks + '</ul>', schema: { "@type": "CollectionPage", name: "프로젝트", url: absolute("/projects") } },
                { pathname: "/blog", title: "블로그 | 김건호", description: "React, TypeScript, 백엔드, 개발 도구와 실무 개념을 기록하는 김건호의 기술 블로그입니다.", content: '<h1>기술 블로그</h1><ul>' + blogLinks + '</ul>', schema: { "@type": "Blog", name: "김건호 기술 블로그", url: absolute("/blog"), author }, lastmod: latestModified },
                { pathname: "/profile", title: "프로필 | 김건호", description: ko.pages.profile.description.intro, content: '<h1>김건호 프로필</h1>' + Object.values(ko.pages.profile.description).map(text => '<p>' + escapeHtml(String(text)) + '</p>').join("") + '<a href="/resume">이력서</a>', schema: { "@type": "ProfilePage", mainEntity: author } },
                { pathname: "/resume", title: "이력서 | 김건호", description: "웹 개발자 김건호의 경력, 기술 스택, 학력과 프로젝트 경험을 확인하세요.", content: '<h1>김건호 이력서</h1><p>' + escapeHtml(ko.pages.resume.description) + '</p><p>React, TypeScript, Java, Spring Boot, PostgreSQL</p><a href="/assets/resume/' + encodeURIComponent("김건호_이력서.pdf") + '">PDF 이력서 다운로드</a> · <a href="/assets/resume/GeonhoKim_Resume_EN.pdf">English resume (PDF)</a>' },
                { pathname: "/contact", title: "연락처 | 김건호", description: ko.pages.contact.subtitle, content: '<h1>연락처</h1><p>' + escapeHtml(ko.pages.contact.subtitle) + '</p><a href="mailto:svvvs5579@naver.com">svvvs5579@naver.com</a>' },
                { pathname: "/uses", title: "사용 도구 | 김건호", description: ko.pages.uses.description, content: '<h1>사용 도구</h1><p>' + escapeHtml(ko.pages.uses.description) + '</p><p>Visual Studio Code, Git, GitHub, Postman, React, TypeScript, Tailwind CSS, Spring Boot, PostgreSQL, Figma, Jira, Slack</p>' },
                { pathname: "/now", title: "지금 | 김건호", description: ko.pages.now.description, content: '<h1>' + escapeHtml(ko.pages.now.title) + '</h1><p>' + escapeHtml(ko.pages.now.description) + '</p>' },
                { pathname: "/changelog", title: "변경 기록 | 김건호", description: ko.pages.changelog.description, content: '<h1>' + escapeHtml(ko.pages.changelog.title) + '</h1><p>' + escapeHtml(ko.pages.changelog.description) + '</p><a href="https://github.com/llvovll89/gh-portfolio/pulls?q=is%3Apr+is%3Amerged">GitHub PR 목록</a>' },
            ];
            for (const project of projects) {
                pages.push({ pathname: "/projects/" + project.slug, title: project.title + " | 김건호", description: project.description, content: projectHtml(project, '<p>' + escapeHtml(project.detailedDescription) + '</p>' + (project.role ? '<h2>담당 범위</h2><p>' + escapeHtml(project.role) + '</p>' : '') + '<h2>기술 스택</h2><p>' + escapeHtml(project.skills.join(", ")) + '</p>'), schema: { "@type": "CreativeWork", name: project.title, description: project.description, url: absolute("/projects/" + project.slug), image: absolute(project.image), creator: author } });
            }
            for (const post of posts) {
                const pathname = "/blog/" + encodeURIComponent(post.slug);
                // HTML 문서 글은 앱이 iframe 으로 보여 주므로 미리 보여 주지 않고 크롤러용 텍스트만 넣음
                const content = post.type === "html"
                    ? '<article><h1>' + escapeHtml(post.title) + '</h1><time datetime="' + escapeHtml(post.date) + '">' + escapeHtml(post.date) + '</time><p>' + escapeHtml(plainSummary(post.body, 1000000)) + '</p></article>' + postNavigation(post, posts)
                    : articleHtml(post, posts);
                pages.push({ pathname, title: post.title + " | 김건호", description: post.summary ?? post.title, article: post, lastmod: postModified(post), content, schema: { "@type": "BlogPosting", headline: post.title, description: post.summary, datePublished: post.date || undefined, dateModified: postModified(post), author, publisher: author, inLanguage: "ko", image: absolute(postOgImagePath(post.slug)), mainEntityOfPage: absolute(pathname), url: absolute(pathname) } });
            }
            const nav = '<nav aria-label="주요 메뉴">' + pages.filter(page => page.pathname.split("/").length <= 2).map(page => '<a href="' + page.pathname + '">' + escapeHtml(page.title.split(" |")[0]) + '</a>').join(' · ') + '</nav>';
            const preview = process.env.VERCEL_ENV === "preview";
            for (const page of pages) {
                const url = absolute(page.pathname);
                const breadcrumbs = [{ "@type": "ListItem", position: 1, name: "홈", item: SITE_URL + "/" }];
                // 글·프로젝트 상세는 목록(블로그/프로젝트) 단계를 사이에 둠
                const parent = page.pathname.startsWith("/blog/") ? { name: "블로그", pathname: "/blog" } : page.pathname.startsWith("/projects/") ? { name: "프로젝트", pathname: "/projects" } : null;
                if (parent) breadcrumbs.push({ "@type": "ListItem", position: 2, name: parent.name, item: absolute(parent.pathname) });
                if (page.pathname !== "/") breadcrumbs.push({ "@type": "ListItem", position: breadcrumbs.length + 1, name: page.title.split(" |")[0], item: url });
                const schema = { "@context": "https://schema.org", "@graph": [author, ...(page.schema ? [page.schema] : []), { "@type": "BreadcrumbList", itemListElement: breadcrumbs }] };
                let html = template.replace(/<title>[^<]*<\/title>/, '<title>' + escapeHtml(page.title) + '</title>');
                const meta = (selector: string, value: string) => {
                    const re = new RegExp('(<meta\\s+' + selector + '\\s+content=")[^"]*("\\s*/?>)', 'i');
                    html = html.replace(re, (_all, before, after) => before + escapeHtml(value) + after);
                };
                meta('name="description"', page.description);
                meta('property="og:title"', page.title);
                meta('property="og:description"', page.description);
                meta('property="og:url"', url);
                meta('property="og:type"', page.article ? "article" : "website");
                meta('name="twitter:title"', page.title);
                meta('name="twitter:description"', page.description);
                if (page.article) {
                    meta('property="og:image"', absolute(postOgImagePath(page.article.slug)));
                    meta('name="twitter:image"', absolute(postOgImagePath(page.article.slug)));
                    meta('property="og:image:width"', "1200");
                    meta('property="og:image:height"', "630");
                }
                const preloads = modulePreloads(bundle, [routeModule(page.pathname), ...(page.article ? [postSources.get(page.article.slug)!] : [])], template)
                    + (page.pathname === "/projects" ? featuredImagePreload() : "");
                html = html.replace('</head>', preloads + '<link rel="canonical" href="' + escapeHtml(url) + '"><meta name="robots" content="' + (preview ? 'noindex, nofollow' : 'index, follow') + '"><script id="seo-schema" type="application/ld+json" data-url="' + escapeHtml(url) + '">' + json(schema) + '</script></head>');
                // #root 밖(형제)에 두어 createRoot가 지우지 않게 함 → 첫 라우트 커밋 시 App에서 제거 (index.html에서 시각적으로 숨김)
                // 앱을 받지 못했을 때 화면에 안 보이는 링크보다 새로고침 버튼(#boot-reload)에 키보드가 먼저 닿도록 맨 뒤에 둠
                const visible = page.pathname === "/" ? "boot-page boot-main boot-home scrolls" : page.pathname.startsWith("/projects/") ? "boot-page boot-main scrolls" : page.article && page.article.type !== "html" ? "boot-page boot-article " + ARTICLE_CLASS.section : "";
                html = html.replace('</body>', () => '<main id="seo-content"' + (visible ? ' class="' + visible + '"' : '') + '>' + (visible ? page.content + nav.replace('<nav ', '<nav class="sr-only" ') : nav + page.content) + '</main>' + fontLink + '</body>');
                const dir = page.pathname === "/" ? outDir : path.join(outDir, decodeURIComponent(page.pathname));
                fs.mkdirSync(dir, { recursive: true });
                fs.writeFileSync(path.join(dir, "index.html"), html);
            }
            const sitemap = '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + pages.map(page => '<url><loc>' + escapeHtml(absolute(page.pathname)) + '</loc>' + (page.lastmod ? '<lastmod>' + escapeHtml(page.lastmod) + '</lastmod>' : '') + '</url>').join('') + '</urlset>';
            fs.writeFileSync(path.join(outDir, "sitemap.xml"), sitemap);
            fs.writeFileSync(path.join(outDir, "robots.txt"), preview ? 'User-agent: *\nDisallow: /\n' : 'User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ' + SITE_URL + '/sitemap.xml\n');
            const rss = '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>김건호 기술 블로그</title><link>' + SITE_URL + '/blog</link><description>김건호의 개발 기록</description><language>ko</language><atom:link href="' + SITE_URL + '/rss.xml" rel="self" type="application/rss+xml"/>' + posts.map(post => '<item><title>' + escapeHtml(post.title) + '</title><link>' + escapeHtml(absolute('/blog/' + encodeURIComponent(post.slug))) + '</link><guid>' + escapeHtml(absolute('/blog/' + encodeURIComponent(post.slug))) + '</guid><description>' + escapeHtml(post.summary ?? post.title) + '</description>' + (post.category ? '<category>' + escapeHtml(post.category) + '</category>' : '') + (post.date ? '<pubDate>' + new Date(post.date).toUTCString() + '</pubDate>' : '') + '</item>').join('') + '</channel></rss>';
            fs.writeFileSync(path.join(outDir, "rss.xml"), rss);
            // llmstxt.org 형식: H1 → 요약 blockquote → H2 섹션별 링크 목록
            const link = (title: string, pathname: string, description?: string) => '- [' + title.replace(/[[\]]/g, "") + '](' + absolute(pathname) + ')' + (description ? ': ' + description.replace(/\s+/g, " ").trim() : '');
            const llms = [
                '# 김건호 (Geonho Kim) 포트폴리오',
                '',
                '> ' + ko.pages.home.summary,
                '',
                '풀스택 웹 개발자 김건호의 포트폴리오와 기술 블로그입니다. 콘텐츠는 기본적으로 한국어이며 UI는 영어·일본어도 지원합니다. 주요 스택: React, TypeScript, Tailwind CSS, Spring Boot, JPA, PostgreSQL.',
                '',
                '## 주요 페이지',
                ...pages.filter(page => !page.article && !page.pathname.startsWith("/projects/")).map(page => link(page.title.split(" |")[0], page.pathname, page.description)),
                '',
                '## 경력',
                ...careers.map(career => '- ' + career.period + ' ' + ko.pages.profile.personalHistory[career.company] + ' · ' + career.position + (career.active ? ' (재직 중)' : '') + ' · ' + (career.highlights.length ? career.highlights.map(key => ko.pages.profile.personalHistory.highlights[key]).join('; ') : ko.pages.profile.personalHistory.description)),
                '',
                '## 프로젝트',
                // 대표 프로젝트를 먼저, 아카이브 프로젝트는 마지막에 — 역할·결정·수치까지 포함해 AI 요약의 근거로 사용
                ...[...projects].sort((a, b) => Number(a.archived ?? false) - Number(b.archived ?? false)).map(project => link(
                    project.title + (project.archived ? ' (아카이브)' : ''),
                    "/projects/" + project.slug,
                    [project.description, project.role && '역할: ' + project.role, project.outcome && '결과: ' + project.outcome, project.decisions?.length && '설계 결정: ' + project.decisions.join('; '), project.metrics?.length && '수치: ' + project.metrics.join('; '), '기술: ' + project.skills.join(', ')].filter(Boolean).join(' · '),
                )),
                '',
                '## 대표 블로그 글',
                ...posts.filter(post => post.featured).map(post => link(post.title, "/blog/" + encodeURIComponent(post.slug), [post.date, post.summary].filter(Boolean).join(" · "))),
                '',
                '## 최신 블로그 글',
                ...posts.filter(post => post.category !== "Notes" && !post.featured).slice(0, 20).map(post => link(post.title, "/blog/" + encodeURIComponent(post.slug), [post.date, post.summary].filter(Boolean).join(" · "))),
                '',
                '## Optional',
                link("RSS 피드 (전체 글 목록)", "/rss.xml"),
                link("사이트맵", "/sitemap.xml"),
                link("GitHub", "https://github.com/llvovll89"),
                '',
            ].join("\n");
            fs.writeFileSync(path.join(outDir, "llms.txt"), llms);
            const ogDir = path.join(outDir, "og", "posts");
            fs.mkdirSync(ogDir, { recursive: true });
            await renderDefaultOgImage(path.join(outDir, DEFAULT_OG_IMAGE_PATH));
            const queue = [...posts];
            await Promise.all(Array.from({ length: 4 }, async () => {
                for (let post = queue.shift(); post; post = queue.shift()) await renderOgImage(post, path.join(outDir, postOgImagePath(post.slug)));
            }));
            fs.writeFileSync(path.join(outDir, "404.html"), template.replace('<div id="root"></div>', '<div id="root"><main style="padding:32px"><h1>페이지를 찾을 수 없습니다</h1><a href="/">홈으로</a></main></div>').replace('</head>', '<meta name="robots" content="noindex, follow"></head>'));
        },
    };
}
