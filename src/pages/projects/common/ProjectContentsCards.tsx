import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { LuArrowUpRight, LuFolderOpen } from "react-icons/lu";
import { Link } from "react-router-dom";
import { OptimizedImage } from "../../../components/OptimizedImage";
import type { Project } from "../projectData";
import { projectPath, useProjects } from "../useProjects";
import { HighlightValue } from "./HighlightValue";
import { featureImage } from "./previewImage";

const PRIMARY_SKILLS = ["React", "TypeScript", "Next.js", "PWA"];

const FeaturedProject = ({ project, first }: { project: Project; first: boolean }) => (
    <li className="project-feature">
        <div className="project-feature-shot">
            <OptimizedImage {...featureImage(project)} alt="" loading={first ? "eager" : "lazy"} fetchPriority={first ? "high" : undefined} style={{ viewTransitionName: `project-shot-${project.slug}` }} />
        </div>
        <div className="project-feature-info">
            <h3><Link to={projectPath(project)} viewTransition>{project.title}</Link></h3>
            <p>{project.description}</p>
            {project.highlight
                ? <p className="project-feature-result"><HighlightValue value={project.highlight.value} />{project.highlight.label}</p>
                : project.outcome && <p className="project-feature-result">{project.outcome}</p>}
            <p className="project-feature-stack">{project.skills.slice(0, 4).join(", ")}</p>
        </div>
    </li>
);

const ProjectRow = ({ project }: { project: Project }) => (
    <li>
        <Link to={projectPath(project)} className="project-row" viewTransition>
            <OptimizedImage src={project.image} sizes="160px" alt="" loading="lazy" style={{ viewTransitionName: `project-shot-${project.slug}` }} />
            <span className="project-row-text">
                <strong>{project.title}</strong>
                <span>{project.description}</span>
            </span>
            {project.highlight && <span className="project-row-result"><HighlightValue value={project.highlight.value} /><span>{project.highlight.label}</span></span>}
            <LuArrowUpRight aria-hidden="true" />
        </Link>
    </li>
);

export const ProjectContentsCards = () => {
    const { t } = useTranslation();
    const projects = useProjects();
    const [selectedSkill, setSelectedSkill] = useState<string | null>(null);
    const [showAllSkills, setShowAllSkills] = useState(false);

    const allSkills = useMemo(() => [...new Set(projects.flatMap((project) => project.skills))].sort(), [projects]);
    const visibleSkills = showAllSkills ? allSkills : [...new Set([...PRIMARY_SKILLS, ...(selectedSkill ? [selectedSkill] : [])])];
    const filteredProjects = selectedSkill ? projects.filter((project) => project.skills.includes(selectedSkill)) : projects;
    // 대표(featured) → 다른 프로젝트 → 보관(archived) 3단으로 나눠, 비중이 다른 작업이 같은 모양으로 섞이지 않게 함
    const tierFeatured = filteredProjects.filter(project => project.featured).sort((a, b) => (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99));
    const tierOther = filteredProjects.filter(project => !project.featured && !project.archived);
    const tierArchived = filteredProjects.filter(project => project.archived && !project.featured);

    return (
        <>
            <div className="filter-chips" role="group" aria-label={t("pages.projects.filterByTech")}>
                <button type="button" aria-pressed={selectedSkill === null} onClick={() => setSelectedSkill(null)}>{t("pages.projects.filterAll")}</button>
                {visibleSkills.map((skill) => <button type="button" key={skill} aria-pressed={selectedSkill === skill} onClick={() => setSelectedSkill(skill)}>{skill}</button>)}
                <button type="button" aria-expanded={showAllSkills} onClick={() => setShowAllSkills(value => !value)}>{t(showAllSkills ? "pages.projects.fewerFilters" : "pages.projects.moreFilters")}</button>
            </div>

            {filteredProjects.length === 0 && (
                <div className="grid min-h-64 place-items-center rounded-[10px] border border-dashed border-line text-center">
                    <div><LuFolderOpen aria-hidden="true" className="mx-auto h-8 w-8 text-muted" /><p className="mt-3 text-sm text-muted">{t("pages.projects.noProjects")}</p></div>
                </div>
            )}
            {tierFeatured.length > 0 && (
                <section className="project-tier" aria-labelledby="featured-projects">
                    <h2 id="featured-projects">{t("pages.projects.featuredProjects")}</h2>
                    <ul className="project-features">{tierFeatured.map((project, index) => <FeaturedProject key={project.id} project={project} first={index === 0} />)}</ul>
                </section>
            )}
            {tierOther.length > 0 && (
                <section className="project-tier" aria-labelledby="other-projects">
                    <h2 id="other-projects">{t("pages.projects.otherProjects")}</h2>
                    <ul className="project-rows">{tierOther.map((project) => <ProjectRow key={project.id} project={project} />)}</ul>
                </section>
            )}
            {tierArchived.length > 0 && (
                <section className="project-tier" aria-labelledby="project-archive">
                    <h2 id="project-archive">{t("pages.projects.archive")}</h2>
                    <ul className="project-rows">{tierArchived.map((project) => <ProjectRow key={project.id} project={project} />)}</ul>
                </section>
            )}
        </>
    );
};
