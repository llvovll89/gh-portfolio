import { OptimizedImage } from "../../components/OptimizedImage";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LuArrowLeft, LuArrowUpRight, LuCheck, LuChevronLeft, LuChevronRight, LuLink } from "react-icons/lu";
import { SiGithub } from "react-icons/si";
import { FeedbackPage } from "../../components/error/FeedbackPage";
import { Header } from "../../components/header/Header";
import { Aside } from "../../components/aside/Aside";
import { Contents } from "../../components/contents/Contents";
import { useSeoMeta } from "../../hooks/useSeoMeta";
import { CardDescAndSkills } from "./common/CardDescAndSkills";
import { projectPath, useProjects } from "./useProjects";

export const ProjectDetail = () => {
    const { slug } = useParams();
    const { t } = useTranslation();
    const projects = useProjects();
    // 목록과 같은 순서(대표 → 다른 → 보관)로 이전/다음을 연결
    const ordered = [
        ...projects.filter(item => item.featured).sort((a, b) => (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99)),
        ...projects.filter(item => !item.featured && !item.archived),
        ...projects.filter(item => item.archived && !item.featured),
    ];
    const projectIndex = ordered.findIndex(item => item.slug === slug);
    const project = ordered[projectIndex];
    const prevProject = projectIndex > 0 ? ordered[projectIndex - 1] : undefined;
    const nextProject = projectIndex >= 0 && projectIndex < ordered.length - 1 ? ordered[projectIndex + 1] : undefined;
    const gallery = project
        // 모바일 미리보기 프로젝트의 데스크톱 원본은 여백이 큰 캡처라 제외
        ? [...new Set([project.previewImage ?? project.image, ...(project.previewLayout === "mobile" ? [] : [project.image])])].map(src => ({ src, mobile: project.previewLayout === "mobile" && src === project.previewImage }))
        : [];
    const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");
    useSeoMeta({
        title: project?.title ?? t("pages.projects.notFound"),
        description: project?.description,
        image: project?.image,
        url: project ? projectPath(project) : undefined,
        noIndex: !project,
    });

    const copyLink = async () => {
        if (!project) return;
        try {
            await navigator.clipboard.writeText(new URL(projectPath(project), window.location.origin).href);
            setCopyState("copied");
        } catch {
            setCopyState("error");
        }
    };

    if (!project) return <FeedbackPage kind="notFound" backTo="/projects" />;

    const { highlight } = project;
    // "10.3초 → 1.1초" 는 개선 전 값을 흐리게 표시하고, 화살표가 없는 수치는 그대로 강조
    const [after, before] = highlight?.value.split(" → ").reverse() ?? [];
    const otherMetrics = project.metrics?.slice(highlight ? 1 : 0) ?? [];

    return <>
        <Header />
        <Aside />
        <Contents>
            <article className="project-detail-page mx-auto w-full max-w-4xl px-2 pb-10 md:px-0">
                <Link to="/projects" className="workbench-button mb-6"><LuArrowLeft aria-hidden="true" />{t("pages.projects.backToProjects")}</Link>
                {project ? <>
                    <header className="project-head">
                        <h1>{project.title}</h1>
                        <p>{project.description}</p>
                    </header>
                    <div className="flex flex-wrap gap-3">
                        {project.link.linkPaused
                            ? <span className="workbench-button workbench-button-paused" aria-disabled="true">{t("pages.projects.linkPaused")}</span>
                            : project.link.projectUrl && <a href={project.link.projectUrl} className="workbench-button workbench-button-primary" target="_blank" rel="noreferrer">{t("pages.projects.viewProject")}<LuArrowUpRight aria-hidden="true" /></a>}
                        <a href={project.link.repositoryUrl} className="workbench-button" target="_blank" rel="noreferrer"><SiGithub aria-hidden="true" />{t("pages.projects.viewRepository")}</a>
                        <button type="button" className="workbench-button" onClick={() => { void copyLink(); }}>{copyState === "copied" ? <LuCheck aria-hidden="true" /> : <LuLink aria-hidden="true" />}{t("pages.projects.copyLink")}</button>
                    </div>
                    <p className="mt-3 text-sm text-muted empty:hidden" role="status">{copyState !== "idle" ? t(`pages.projects.${copyState === "copied" ? "linkCopied" : "copyError"}`) : ""}</p>
                    {/* 채용 담당자가 스크롤하지 않고도 성과를 보도록 측정 결과를 스크린샷보다 먼저 */}
                    {!!project.metrics?.length && (
                        <section className="project-keyresults" aria-labelledby="project-keyresults-title">
                            <h2 id="project-keyresults-title">{t("pages.projects.metrics")}</h2>
                            {highlight && (
                                <p className="project-highlight">
                                    <strong>{before && <><span>{before}</span> <i aria-hidden="true">→</i> </>}{after}</strong>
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
                    <div className="project-dialog-body"><CardDescAndSkills project={project} headingLevel={2} /></div>
                    <nav className="project-pager" aria-label={t("pages.projects.backToProjects")}>
                        {prevProject ? <Link to={projectPath(prevProject)} viewTransition><span><LuChevronLeft aria-hidden="true" />{t("pages.projects.prevProject")}</span><strong>{prevProject.title}</strong></Link> : <span />}
                        {nextProject && <Link to={projectPath(nextProject)} className="is-next" viewTransition><span>{t("pages.projects.nextProject")}<LuChevronRight aria-hidden="true" /></span><strong>{nextProject.title}</strong></Link>}
                    </nav>

                </> : <h1 className="text-2xl font-bold">{t("pages.projects.notFound")}</h1>}
            </article>
        </Contents>
    </>;
};
