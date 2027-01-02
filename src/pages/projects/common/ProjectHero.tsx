import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LuArrowLeft, LuArrowUpRight, LuCheck, LuLink } from "react-icons/lu";
import { SiGithub } from "react-icons/si";
import { OptimizedImage } from "../../../components/OptimizedImage";
import type { Project } from "../projectData";
import { HighlightValue } from "./HighlightValue";

export type CopyState = "idle" | "copied" | "error";

/**
 * 프로젝트 상세의 첫 화면(제목·버튼·수치·대표 이미지).
 * 앱을 받기 전에 보여 줄 HTML 도 빌드가 이 컴포넌트로 만들므로(build/seo.ts) 브라우저 기능을 쓰지 않고, 복사 동작은 ProjectDetail 이 넘겨줌
 */
export const ProjectHero = ({ project, copyState = "idle", onCopyLink }: { project: Project; copyState?: CopyState; onCopyLink?: () => void }) => {
    const { t } = useTranslation();
    const { highlight, link } = project;
    const otherMetrics = project.metrics?.slice(highlight ? 1 : 0) ?? [];
    // 모바일 미리보기 프로젝트의 데스크톱 원본은 여백이 큰 캡처라 제외
    const gallery = [...new Set([project.previewImage ?? project.image, ...(project.previewLayout === "mobile" ? [] : [project.image])])]
        .map(src => ({ src, mobile: project.previewLayout === "mobile" && src === project.previewImage }));

    return <>
        <Link to="/projects" className="workbench-button mb-6"><LuArrowLeft aria-hidden="true" />{t("pages.projects.backToProjects")}</Link>
        <header className="project-head">
            <h1>{project.title}</h1>
            <p>{project.description}</p>
        </header>
        <div className="flex flex-wrap gap-3">
            {link.linkPaused
                ? <span className="workbench-button workbench-button-paused" aria-disabled="true">{t("pages.projects.linkPaused")}</span>
                : link.projectUrl && <a href={link.projectUrl} className="workbench-button workbench-button-primary" target="_blank" rel="noreferrer">{t("pages.projects.viewProject")}<LuArrowUpRight aria-hidden="true" /></a>}
            <a href={link.repositoryUrl} className="workbench-button" target="_blank" rel="noreferrer"><SiGithub aria-hidden="true" />{t("pages.projects.viewRepository")}</a>
            <button type="button" className="workbench-button" onClick={onCopyLink}>{copyState === "copied" ? <LuCheck aria-hidden="true" /> : <LuLink aria-hidden="true" />}{t("pages.projects.copyLink")}</button>
        </div>
        <p className="mt-3 text-sm text-muted empty:hidden" role="status">{copyState !== "idle" ? t(`pages.projects.${copyState === "copied" ? "linkCopied" : "copyError"}`) : ""}</p>
        {/* 채용 담당자가 스크롤하지 않고도 성과를 보도록 측정 결과를 스크린샷보다 먼저 */}
        {!!project.metrics?.length && (
            <section className="project-keyresults" aria-labelledby="project-keyresults-title">
                <h2 id="project-keyresults-title">{t("pages.projects.metrics")}</h2>
                {highlight && (
                    <p className="project-highlight">
                        <HighlightValue value={highlight.value} />
                        {highlight.label}
                    </p>
                )}
                {otherMetrics.length > 0 && <ul>{otherMetrics.map(item => <li key={item}>{item}</li>)}</ul>}
            </section>
        )}
        {/* 목록 카드와 이어지는 스크린샷을 먼저, 데스크톱 전체 화면이 따로 있으면 함께 보여줌 */}
        <div className="project-gallery">
            {gallery.map((shot, index) => (
                <div key={shot.src} className={`project-gallery-item${shot.mobile ? " project-gallery-item-mobile" : " project-gallery-wide"}`}>
                    <OptimizedImage
                        style={index === 0 ? { viewTransitionName: `project-shot-${project.slug}` } : undefined}
                        src={shot.src}
                        alt={gallery.length > 1 ? t("pages.projects.gallery", { title: project.title, index: index + 1 }) : t("pages.projects.screenshot", { title: project.title })}
                        sizes={shot.mobile ? "320px" : "(max-width: 639px) calc(100vw - 32px), 896px"}
                        fetchPriority={index === 0 ? "high" : undefined}
                        loading={index === 0 ? "eager" : "lazy"}
                    />
                </div>
            ))}
        </div>
    </>;
};
