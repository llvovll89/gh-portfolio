import { useUiText } from "../../../hooks/useUiText";
import { memo, startTransition, Suspense, useEffect, useRef, useState, type ComponentType, type CSSProperties } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
// 라이트 테마는 토큰 대비가 WCAG AA(4.5:1)를 만족하는 a11y-one-light 사용
import oneLight from "react-syntax-highlighter/dist/esm/styles/prism/a11y-one-light";
import { useThemeStyle } from "../../../hooks/useThemeStyle";
import vscDarkPlus from "react-syntax-highlighter/dist/esm/styles/prism/vsc-dark-plus";
import { slugifyHeading } from "../../../utils/parseToc";
import { scrollToHeading } from "../../../utils/scrollToHeading";
import { isPlainLeftClick } from "../../../utils/isPlainLeftClick";
import { DETAIL_SCROLL_ID } from "./Detail";
import { retryableLazy, useRetryableLazy } from "../../../hooks/useRetryableLazy";
import { logger } from "../../../utils/logger";
import type { CodeHighlighterProps } from "./CodeHighlighter";

// 코드 색칠(약 30KB)은 글을 읽는 데 꼭 필요하지 않으므로, 색 없는 코드를 먼저 보여 주고 따로 받아 입힘
let highlighterFailed = false;
const codeHighlighterLoader = retryableLazy<ComponentType<CodeHighlighterProps>>(() => import("./CodeHighlighter").then(
    module => ({ default: module.CodeHighlighter }),
    (error: unknown) => {
        // 코드 블록마다 오류가 나지 않도록 여기서 한 번만 처리하고, 이 글은 색 없이 보여 줌
        logger.warn("코드 색칠 로드 실패", error);
        highlighterFailed = true;
        return { default: ({ codeString }: CodeHighlighterProps) => <>{codeString}</> };
    },
));

function extractText(children: unknown): string {
    if (typeof children === "string") return children;
    if (typeof children === "number") return String(children);
    if (Array.isArray(children)) return children.map(extractText).join("");
    if (children && typeof children === "object" && "props" in children) {
        const el = children as { props: { children: unknown } };
        return extractText(el.props.children);
    }
    return "";
}

const CODE_STYLE: CSSProperties = {
    margin: 0,
    padding: "1rem",
    maxWidth: "100%",
    overflowX: "auto",
    fontSize: "clamp(0.85rem, 1.5vw, 0.95rem)",
    fontFamily: "var(--font-mono)",
};

function CodeBlock({ language, codeString }: { language: string; codeString: string }) {
    const uiText = useUiText();
    const [copied, setCopied] = useState(false);
    const { isDark } = useThemeStyle();
    const { Component: CodeHighlighter } = useRetryableLazy(codeHighlighterLoader);
    const theme = isDark ? vscDarkPlus : oneLight;
    const preRef = useRef<HTMLPreElement>(null);
    const [nearViewport, setNearViewport] = useState(false);

    // 긴 글의 코드를 한꺼번에 색칠하면 문서 전체 레이아웃이 반복돼 화면이 수 초간 막히므로, 화면 근처(위아래 한 화면)에 온 블록만 색칠
    useEffect(() => {
        const pre = preRef.current;
        if (!pre) return;
        const observer = new IntersectionObserver((entries) => {
            if (!entries.some(entry => entry.isIntersecting)) return;
            observer.disconnect();
            startTransition(() => setNearViewport(true));
        }, { root: document.getElementById(DETAIL_SCROLL_ID), rootMargin: "100% 0px" });
        observer.observe(pre);
        return () => observer.disconnect();
    }, []);

    const handleCopy = () => {
        void navigator.clipboard.writeText(codeString).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };

    return (
        <div className="relative group my-4 max-w-full overflow-hidden rounded-lg">
            {/* 색이 입혀질 때 본문이 밀리거나 스크롤·포커스가 풀리지 않도록 pre·code 는 그대로 두고 안쪽 글자만 교체 (react-syntax-highlighter 와 같은 스타일) */}
            <pre
                ref={preRef}
                // 가로 스크롤되는 긴 코드를 키보드로도 스크롤할 수 있게 포커스 가능 영역으로 둠 (WCAG 2.1.1)
                // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
                tabIndex={0}
                role="region"
                aria-label={uiText("코드 블록")}
                style={{ ...theme['pre[class*="language-"]'], ...CODE_STYLE }}
            >
                <code
                    className={`language-${language}`}
                    style={{ whiteSpace: "pre", ...theme['code[class*="language-"]'], ...theme[`code[class*="language-${language}"]`] }}
                >
                    {language === "text" || !nearViewport ? codeString : (
                        <Suspense fallback={codeString}>
                            <CodeHighlighter language={language} codeString={codeString} theme={theme} />
                        </Suspense>
                    )}
                </code>
            </pre>
            <button
                type="button"
                onClick={handleCopy}
                className="absolute top-2 right-2 px-2 py-1 rounded text-xs font-mono transition-all opacity-0 group-hover:opacity-100 cursor-pointer"
                style={{
                    background: "var(--surface-panel)",
                    color: copied ? "var(--success)" : "var(--text-muted)",
                    border: "1px solid var(--line)",
                }}
                aria-label={uiText("코드 복사")}
            >
                {copied ? uiText("복사됨!") : uiText("복사")}
            </button>
        </div>
    );
}

type Props = {
    content: string;
};

type HastProps = { node?: unknown; className?: string };

/**
 * react-markdown 이 넘기는 hast `node` 는 DOM 속성(node="[object Object]")으로 새지 않게 제거하고,
 * hast className(GFM task list 의 contains-task-list 등)은 덮어쓰지 않고 기본 스타일 뒤에 합침
 */
function domProps<P extends HastProps>(props: P, base: string): Omit<P, "node" | "className"> & { className: string } {
    const { node, className, ...rest } = props;
    void node;
    return { ...rest, className: className ? `${base} ${className}` : base };
}

export const MarkdownRenderer = memo(({ content }: Props) => {
    // 실패했으면 다음 글에서 다시 시도. 렌더 도중에 초기화하면 나눠 그리는 코드 블록들이 저마다 다시 요청하므로 글을 벗어날 때 초기화
    useEffect(() => () => {
        if (!highlighterFailed) return;
        highlighterFailed = false;
        codeHighlighterLoader.reset();
    }, []);
    const overflowXStyle = `max-w-full break-words`;
    const idCounts = new Map<string, number>();
    const headingId = (children: unknown) => {
        const baseId = slugifyHeading(extractText(children));
        const count = (idCounts.get(baseId) ?? 0) + 1;
        idCounts.set(baseId, count);
        return (count > 1 ? `${baseId}-${count}` : baseId) || undefined;
    };
    const linkStyle = "text-primary underline underline-offset-4 text-[clamp(0.95rem,1.5vw,1.1rem)]";

    return (
        <article lang="ko" className="w-full h-full flex flex-col bg-panel text-foreground md:p-4 p-3 rounded-[5px]">
            <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                    // 페이지 h1 은 Detail 의 글 제목 — 본문 `# ` 은 h2 로 내려 문서당 h1 하나 유지 (TOC·id 순번엔 미포함)
                    h1: ({ children, ...props }) => (
                        <h2 {...domProps(props, `mt-6 mb-4 text-3xl font-bold ${overflowXStyle} text-[clamp(1.5rem,2.5vw,2.5rem)]`)}>{children}</h2>
                    ),
                    // footnote 제목처럼 hast 가 id 를 가진 경우 그 id 를 유지
                    h2: ({ children, ...props }) => (
                        <h2
                            {...domProps(props, `mt-6 mb-3 text-2xl font-bold ${overflowXStyle} text-[clamp(1.25rem,2vw,2rem)]`)}
                            id={props.id ?? headingId(children)}
                        >
                            {children}
                        </h2>
                    ),
                    h3: ({ children, ...props }) => (
                        <h3
                            {...domProps(props, `mt-5 mb-2 text-xl font-semibold ${overflowXStyle} text-[clamp(1.1rem,1.5vw,1.5rem)]`)}
                            id={props.id ?? headingId(children)}
                        >
                            {children}
                        </h3>
                    ),
                    p: (props) => (
                        <p {...domProps(props, "my-3 leading-7 text-foreground text-[clamp(0.95rem,1.5vw,1.1rem)]")} />
                    ),
                    a: ({ href, children, ...props }) => {
                        if (href?.startsWith("#")) {
                            return (
                                <a
                                    {...domProps(props, linkStyle)}
                                    href={href}
                                    onClick={(e) => {
                                        if (!isPlainLeftClick(e)) return;
                                        // 대상 heading 을 못 찾으면 브라우저 기본 동작(footnote 등)에 맡김
                                        if (scrollToHeading(href, DETAIL_SCROLL_ID)) e.preventDefault();
                                    }}
                                >
                                    {children}
                                </a>
                            );
                        }
                        return (
                            <a {...domProps(props, linkStyle)} href={href} target="_blank" rel="noreferrer">
                                {children}
                            </a>
                        );
                    },
                    ul: (props) => <ul {...domProps(props, "my-3 list-disc pl-6")} />,
                    ol: (props) => <ol {...domProps(props, "my-3 list-decimal pl-6")} />,
                    li: (props) => <li {...domProps(props, "my-1")} />,
                    blockquote: (props) => (
                        <blockquote {...domProps(props, "my-4 border-l-4 border-line pl-4 text-foreground text-[clamp(0.95rem,1.5vw,1.1rem)] italic")} />
                    ),
                    pre: ({ children }) => <>{children}</>,
                    code: ({ className, children }) => {
                        const isBlock = Boolean(className); // ```ts 같은 경우 className에 language-xxx 들어옴
                        if (isBlock) {
                            const match = /language-(\w+)/.exec(className ?? "");
                            const language = match?.[1] ?? "text";
                            const codeString = extractText(children).replace(/\n$/, "");
                            return <CodeBlock language={language} codeString={codeString} />;
                        }

                        return (
                            <code className="rounded bg-inset px-1.5 py-0.5 text-foreground text-[clamp(0.9rem,1.5vw,1rem)]">
                                {children}
                            </code>
                        );
                    },
                    hr: (props) => <hr {...domProps(props, "my-6 border-line")} />,
                    img: (props) => (
                        <img loading="lazy" {...domProps(props, "max-w-full h-auto rounded-lg my-4")} alt={props.alt ?? ""} />
                    ),
                    table: (props) => (
                        <div className="my-4 max-w-full overflow-x-auto scrolls">
                            <table {...domProps(props, "w-full border-collapse text-[clamp(0.85rem,1.5vw,1rem)]")} />
                        </div>
                    ),
                    th: (props) => (
                        <th {...domProps(props, "border border-line bg-inset text-foreground px-3 py-2 text-left font-semibold whitespace-nowrap")} />
                    ),
                    td: (props) => <td {...domProps(props, "border border-line px-3 py-2 align-top text-foreground")} />,
                }}
            >
                {content}
            </ReactMarkdown>
        </article>
    );
});
