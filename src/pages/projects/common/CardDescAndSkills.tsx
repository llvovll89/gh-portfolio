import type { Project } from "../projectData";
import { useTranslation } from "react-i18next";

export const CardDescAndSkills = ({ project, headingLevel = 3 }: { project: Project; headingLevel?: 2 | 3 }) => {
    const { t } = useTranslation();
    const Heading = headingLevel === 2 ? "h2" : "h3";
    const SubHeading = headingLevel === 2 ? "h3" : "h4";
    const hasSolution = !!project.contributions?.length || !!project.decisions?.length;
    const hasResult = !!project.outcome || !!project.metrics?.length;
    return (
        <div className="project-detail-sections">
            {project.role && <div className="project-detail-role"><Heading>{t("pages.projects.role")}</Heading><p>{project.role}</p></div>}
            {/* 프로젝트마다 흩어져 있던 항목을 문제 → 해결 → 결과 흐름으로 고정해 어느 상세에서든 같은 순서로 읽히게 함 */}
            {(project.challenge || hasSolution || hasResult) && (
                <ol className="project-case">
                    {project.challenge && (
                        <li className="project-case-step">
                            <Heading>{t("pages.projects.challenge")}</Heading>
                            <p>{project.challenge}</p>
                        </li>
                    )}
                    {hasSolution && (
                        <li className="project-case-step">
                            <Heading>{t("pages.projects.solution")}</Heading>
                            {!!project.contributions?.length && <><SubHeading>{t("pages.projects.contributions")}</SubHeading><ul>{project.contributions.map(item => <li key={item}>{item}</li>)}</ul></>}
                            {!!project.decisions?.length && <><SubHeading>{t("pages.projects.decisions")}</SubHeading><ul>{project.decisions.map(item => <li key={item}>{item}</li>)}</ul></>}
                        </li>
                    )}
                    {hasResult && (
                        <li className="project-case-step">
                            <Heading>{t("pages.projects.outcome")}</Heading>
                            {project.outcome && <p>{project.outcome}</p>}
                            {!!project.metrics?.length && <><SubHeading>{t("pages.projects.metrics")}</SubHeading><ul className="project-case-metrics">{project.metrics.map(item => <li key={item}>{item}</li>)}</ul></>}
                        </li>
                    )}
                </ol>
            )}
            <section><Heading>{t("pages.projects.projectIntro")}</Heading><p>{project.detailedDescription}</p></section>
            <section><Heading>{t("pages.projects.techStack")}</Heading><div className="project-detail-tags">{project.skills.map(skill => <span key={skill}>{skill}</span>)}</div></section>
            {/* 1인 프로젝트는 '팀 구성: 김건호'가 정보가 되지 않으므로 2인 이상일 때만 표시 */}
            {project.projectMembers.length > 1 && <section><Heading>{t("pages.projects.team")}</Heading><p>{project.projectMembers.join(", ")}</p></section>}
        </div>
    );
};
