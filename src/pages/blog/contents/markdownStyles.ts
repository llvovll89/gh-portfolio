/**
 * 글 화면의 모양 — 앱(Detail·MarkdownRender)과 빌드가 만드는 정적 HTML(build/seo.ts)이 함께 사용.
 * 앱을 받기 전에 보이는 글과 받은 뒤의 글이 달라 보이지 않도록 여기서만 수정
 */
const text = "text-[clamp(0.95rem,1.5vw,1.1rem)]";
const wrap = "max-w-full break-words";

export const MARKDOWN_CLASS = {
    article: "article-blocks w-full h-full flex flex-col text-foreground [&>:first-child]:mt-0",
    h1: `mt-12 mb-4 text-3xl font-bold ${wrap} text-[clamp(1.5rem,2.5vw,2.5rem)]`,
    h2: `mt-12 mb-4 text-2xl font-bold ${wrap} text-[clamp(1.25rem,2vw,2rem)]`,
    h3: `mt-8 mb-2 text-xl font-semibold ${wrap} text-[clamp(1.1rem,1.5vw,1.5rem)]`,
    p: `my-3 leading-[1.75] text-foreground ${text}`,
    a: `text-primary underline underline-offset-4 ${text}`,
    ul: `my-3 list-disc pl-6 leading-[1.75] ${text}`,
    ol: `my-3 list-decimal pl-6 leading-[1.75] ${text}`,
    li: "my-1",
    blockquote: `my-4 border-l-4 border-line pl-4 text-muted ${text}`,
    codeBlock: "relative group my-4 max-w-full overflow-hidden rounded-lg border border-line",
    code: "rounded border border-line bg-panel px-1.5 py-0.5 text-foreground text-[clamp(0.9rem,1.5vw,1rem)]",
    hr: "mt-10 -mb-2 border-line",
    img: "max-w-full h-auto rounded-lg my-4",
    tableWrap: "my-4 max-w-full overflow-x-auto scrolls",
    table: "w-full border-collapse text-[clamp(0.85rem,1.5vw,1rem)]",
    th: "border border-line bg-panel text-foreground px-3 py-2 text-left font-semibold whitespace-nowrap",
    td: "border border-line px-3 py-2 align-top text-foreground",
} as const;

/** 글 머리(제목·날짜·태그·요약)와 본문 열 */
export const ARTICLE_CLASS = {
    section: "overflow-y-auto scrolls flex flex-col p-4 sm:p-6 md:py-10 md:px-15 bg-base-navy",
    back: "mb-4 mx-auto w-full max-w-275",
    header: "mb-6 mx-auto w-full max-w-275",
    titleRow: "flex items-start justify-between gap-3 sm:gap-4",
    title: "max-w-[24em] break-keep text-[clamp(1.6rem,5vw,2.25rem)] font-bold leading-tight tracking-tight text-foreground",
    meta: "mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm select-none text-muted",
    metaText: "text-[clamp(0.75rem,1.5vw,0.9rem)]",
    tag: "rounded-md border border-line bg-panel text-foreground px-2 py-0.5 text-xs",
    summary: "mt-3 max-w-[68ch] break-keep text-muted",
    series: "max-w-190 rounded-[10px] border border-line bg-panel px-4 py-1",
    toc: "xl:hidden mb-5 mx-auto w-full max-w-275 rounded-[10px] border border-line bg-panel",
    columns: "flex xl:gap-10 items-start mx-auto w-full max-w-275",
    body: "flex-1 min-w-0 max-w-190",
} as const;

/** 모바일에서 태그가 여러 줄을 차지해 본문이 첫 화면 밖으로 밀리지 않도록 앞의 몇 개만 표시 */
export const MOBILE_TAG_LIMIT = 3;
