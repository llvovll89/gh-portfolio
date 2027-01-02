import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import { FeedbackPage } from "../../components/error/FeedbackPage";
import { Header } from "../../components/header/Header";
import { Aside } from "../../components/aside/Aside";
import { Contents } from "../../components/contents/Contents";
import { useSeoMeta } from "../../hooks/useSeoMeta";
import { CardDescAndSkills } from "./common/CardDescAndSkills";
import { ProjectHero, type CopyState } from "./common/ProjectHero";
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
    const [copyState, setCopyState] = useState<CopyState>("idle");
    useSeoMeta({
        title: project?.title ?? t("pages.projects.notFound"),
        description: project?.description,
        image: project?.image,
        url: project ? projectPath(project) : undefined,
        noIndex: !project,
    });

    if (!project) return <FeedbackPage kind="notFound" backTo="/projects" />;

    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(new URL(projectPath(project), window.location.origin).href);
            setCopyState("copied");
        } catch {
            setCopyState("error");
        }
    };

    return <>
        <Header />
        <Aside />
        <Contents>
            <article className="project-detail-page mx-auto w-full max-w-4xl px-2 pb-10 md:px-0">
                <ProjectHero project={project} copyState={copyState} onCopyLink={() => { void copyLink(); }} />
                <div className="project-dialog-body"><CardDescAndSkills project={project} headingLevel={2} /></div>
                <nav className="project-pager" aria-label={t("pages.projects.backToProjects")}>
                    {prevProject ? <Link to={projectPath(prevProject)} viewTransition><span><LuChevronLeft aria-hidden="true" />{t("pages.projects.prevProject")}</span><strong>{prevProject.title}</strong></Link> : <span />}
                    {nextProject && <Link to={projectPath(nextProject)} className="is-next" viewTransition><span>{t("pages.projects.nextProject")}<LuChevronRight aria-hidden="true" /></span><strong>{nextProject.title}</strong></Link>}
                </nav>
            </article>
        </Contents>
    </>;
};
