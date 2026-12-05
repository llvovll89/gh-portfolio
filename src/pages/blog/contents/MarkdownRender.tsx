import { useUiText } from "../../../hooks/useUiText";
import { memo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
// PrismAsyncLight 는 전체 언어(~280개)를 청크로 내보내 PWA precache 가 비대해짐 → 사용하는 언어만 정적 등록
import { PrismLight as SyntaxHighlighter } from "react-syntax-highlighter";
// 라이트 테마는 토큰 대비가 WCAG AA(4.5:1)를 만족하는 a11y-one-light 사용
import oneLight from "react-syntax-highlighter/dist/esm/styles/prism/a11y-one-light";
import { useThemeStyle } from "../../../hooks/useThemeStyle";
import vscDarkPlus from "react-syntax-highlighter/dist/esm/styles/prism/vsc-dark-plus";
import tsxLang from "react-syntax-highlighter/dist/esm/languages/prism/tsx";
import typescriptLang from "react-syntax-highlighter/dist/esm/languages/prism/typescript";
import jsxLang from "react-syntax-highlighter/dist/esm/languages/prism/jsx";
import javascriptLang from "react-syntax-highlighter/dist/esm/languages/prism/javascript";
import jsonLang from "react-syntax-highlighter/dist/esm/languages/prism/json";
import bashLang from "react-syntax-highlighter/dist/esm/languages/prism/bash";
import cssLang from "react-syntax-highlighter/dist/esm/languages/prism/css";
import markupLang from "react-syntax-highlighter/dist/esm/languages/prism/markup";
import pythonLang from "react-syntax-highlighter/dist/esm/languages/prism/python";
import sqlLang from "react-syntax-highlighter/dist/esm/languages/prism/sql";
import markdownLang from "react-syntax-highlighter/dist/esm/languages/prism/markdown";
import javaLang from "react-syntax-highlighter/dist/esm/languages/prism/java";
import yamlLang from "react-syntax-highlighter/dist/esm/languages/prism/yaml";
import powershellLang from "react-syntax-highlighter/dist/esm/languages/prism/powershell";
import nginxLang from "react-syntax-highlighter/dist/esm/languages/prism/nginx";
import graphqlLang from "react-syntax-highlighter/dist/esm/languages/prism/graphql";
import dockerLang from "react-syntax-highlighter/dist/esm/languages/prism/docker";
import httpLang from "react-syntax-highlighter/dist/esm/languages/prism/http";
import cLang from "react-syntax-highlighter/dist/esm/languages/prism/c";
import groovyLang from "react-syntax-highlighter/dist/esm/languages/prism/groovy";
import batchLang from "react-syntax-highlighter/dist/esm/languages/prism/batch";
import { slugifyHeading } from "../../../utils/parseToc";
import { scrollToHeading } from "../../../utils/scrollToHeading";
import { isPlainLeftClick } from "../../../utils/isPlainLeftClick";
import { DETAIL_SCROLL_ID } from "./Detail";

SyntaxHighlighter.registerLanguage("tsx", tsxLang);
SyntaxHighlighter.registerLanguage("typescript", typescriptLang);
SyntaxHighlighter.registerLanguage("ts", typescriptLang);
SyntaxHighlighter.registerLanguage("jsx", jsxLang);
SyntaxHighlighter.registerLanguage("javascript", javascriptLang);
SyntaxHighlighter.registerLanguage("js", javascriptLang);
SyntaxHighlighter.registerLanguage("json", jsonLang);
SyntaxHighlighter.registerLanguage("bash", bashLang);
SyntaxHighlighter.registerLanguage("sh", bashLang);
SyntaxHighlighter.registerLanguage("shell", bashLang);
SyntaxHighlighter.registerLanguage("css", cssLang);
SyntaxHighlighter.registerLanguage("html", markupLang);
SyntaxHighlighter.registerLanguage("xml", markupLang);
SyntaxHighlighter.registerLanguage("python", pythonLang);
SyntaxHighlighter.registerLanguage("py", pythonLang);
SyntaxHighlighter.registerLanguage("sql", sqlLang);
SyntaxHighlighter.registerLanguage("markdown", markdownLang);
SyntaxHighlighter.registerLanguage("java", javaLang);
SyntaxHighlighter.registerLanguage("yaml", yamlLang);
SyntaxHighlighter.registerLanguage("yml", yamlLang);
SyntaxHighlighter.registerLanguage("powershell", powershellLang);
SyntaxHighlighter.registerLanguage("ps1", powershellLang);
SyntaxHighlighter.registerLanguage("nginx", nginxLang);
SyntaxHighlighter.registerLanguage("graphql", graphqlLang);
SyntaxHighlighter.registerLanguage("dockerfile", dockerLang);
SyntaxHighlighter.registerLanguage("docker", dockerLang);
SyntaxHighlighter.registerLanguage("http", httpLang);
SyntaxHighlighter.registerLanguage("c", cLang);
SyntaxHighlighter.registerLanguage("groovy", groovyLang);
SyntaxHighlighter.registerLanguage("cmd", batchLang);
SyntaxHighlighter.registerLanguage("batch", batchLang);
SyntaxHighlighter.registerLanguage("svg", markupLang);
SyntaxHighlighter.registerLanguage("md", markdownLang);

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

function CodeBlock({ language, codeString }: { language: string; codeString: string }) {
    const uiText = useUiText();
    const [copied, setCopied] = useState(false);
    const { isDark } = useThemeStyle();

    const handleCopy = () => {
        void navigator.clipboard.writeText(codeString).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };

    return (
        <div className="relative group my-4 max-w-full overflow-hidden rounded-lg">
            <SyntaxHighlighter
                language={language}
                style={isDark ? vscDarkPlus : oneLight}
                // 가로 스크롤되는 긴 코드를 키보드로도 스크롤할 수 있게 포커스 가능 영역으로 둠 (WCAG 2.1.1)
                tabIndex={0}
                role="region"
                aria-label={uiText("코드 블록")}
                showLineNumbers={false}
                customStyle={{
                    margin: 0,
                    padding: "1rem",
                    maxWidth: "100%",
                    overflowX: "auto",
                    fontSize: "clamp(0.85rem, 1.5vw, 0.95rem)",
                    fontFamily: "var(--font-mono)",
                }}
            >
                {codeString}
            </SyntaxHighlighter>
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
