import { useRef, useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { LuArrowUpRight } from "react-icons/lu";
import { OptimizedImage } from "../../../../components/OptimizedImage";
import type { Project } from "../../../projects/projectData";
import { showcaseImage } from "../../../projects/common/previewImage";
import { projectPath } from "../../../projects/useProjects";

/** 홈 첫 화면의 에디터 창 — 파일 탭을 바꾸듯 대표 프로젝트의 실제 화면을 넘겨 봄 */
export const HomeShowcase = ({ projects }: { projects: Project[] }) => {
    const { t } = useTranslation();
    const [active, setActive] = useState(0);
    const tabs = useRef<(HTMLButtonElement | null)[]>([]);

    const handleKeyDown = (event: KeyboardEvent) => {
        const last = projects.length - 1;
        const targets: Record<string, number> = {
            ArrowRight: active === last ? 0 : active + 1,
            ArrowLeft: active === 0 ? last : active - 1,
            Home: 0,
            End: last,
        };
        const next = targets[event.key];
        if (next === undefined) return;
        event.preventDefault();
        setActive(next);
        tabs.current[next]?.focus();
    };

    return (
        <section className="home-window" aria-label={t("pages.home.featured")}>
            <div className="home-window-tabs" role="tablist" aria-label={t("pages.home.featured")}>
                {projects.map((project, index) => (
                    <button
                        key={project.id}
                        ref={element => { tabs.current[index] = element; }}
                        type="button"
                        role="tab"
                        id={`showcase-tab-${project.slug}`}
                        aria-controls={`showcase-panel-${project.slug}`}
                        aria-selected={index === active}
                        tabIndex={index === active ? 0 : -1}
                        onClick={() => setActive(index)}
                        onKeyDown={handleKeyDown}
                    >
                        {project.title}
                    </button>
                ))}
            </div>
            {projects.map((project, index) => (
                <div
                    key={project.id}
                    role="tabpanel"
                    id={`showcase-panel-${project.slug}`}
                    aria-labelledby={`showcase-tab-${project.slug}`}
                    hidden={index !== active}
                    className="home-window-panel"
                >
                    <div className="home-window-shot">
                        {/* 숨은 탭의 화면도 낮은 우선순위로 미리 받아, 탭을 눌렀을 때 빈 칸이 보이지 않게 함 */}
                        <OptimizedImage {...showcaseImage(project)} alt="" loading="eager" fetchPriority={index === 0 ? "high" : "low"} style={{ viewTransitionName: `project-shot-${project.slug}` }} />
                    </div>
                    <div className="home-window-info">
                        <h2><Link to={projectPath(project)} viewTransition>{project.title}</Link></h2>
                        <p>{project.description}</p>
                        {project.outcome && <p className="home-window-outcome">{project.outcome}</p>}
                        <p className="home-window-stack">{project.skills.slice(0, 4).join(", ")}</p>
                        <span className="home-window-more" aria-hidden="true">{t("pages.projects.viewDetails")} <LuArrowUpRight /></span>
                    </div>
                </div>
            ))}
        </section>
    );
};
