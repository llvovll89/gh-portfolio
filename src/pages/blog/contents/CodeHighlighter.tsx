import type { CSSProperties, ReactNode } from "react";
// PrismAsyncLight 는 전체 언어(~280개)를 청크로 내보내 PWA precache 가 비대해짐 → 사용하는 언어만 정적 등록
import { PrismLight as SyntaxHighlighter } from "react-syntax-highlighter";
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

export type CodeHighlighterProps = {
    language: string;
    codeString: string;
    theme: Record<string, CSSProperties>;
};

const Bare = ({ children }: { children?: ReactNode }) => <>{children}</>;

/** 색칠한 글자 조각만 렌더 — pre·code 는 MarkdownRender 의 CodeBlock 이 가지고 있음 */
export const CodeHighlighter = ({ language, codeString, theme }: CodeHighlighterProps) => (
    <SyntaxHighlighter language={language} style={theme} PreTag={Bare} CodeTag={Bare}>
        {codeString}
    </SyntaxHighlighter>
);
