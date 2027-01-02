import { OptimizedImage } from "../../../../components/OptimizedImage";
import { useTranslation } from "react-i18next";
import { LuArrowUpRight, LuFileText, LuMail } from "react-icons/lu";
import { useHandlePushPath } from "../../../../hooks/useHandlePushPath";
import { BLOG, CONTACT, PROJECTS, RESUME } from "../../../../routes/route";
import { Link } from "react-router-dom";
import { projectPath, useProjects } from "../../../projects/useProjects";
import { careers } from "../../../profile/careerData";
import { loadAllPosts } from "../../../../utils/loadAllPosts";
import { sortPosts } from "../../../../utils/blogFilters";
import { isPlainLeftClick } from "../../../../utils/isPlainLeftClick";
import { HomeShowcase } from "./HomeShowcase";

const RECENT_POST_COUNT = 4;
const recentPosts = sortPosts(loadAllPosts().filter(post => post.category !== "Notes"), "desc").slice(0, RECENT_POST_COUNT);

export const MainContents = () => {
    const { t } = useTranslation();
    const handlePushPath = useHandlePushPath();
    const projects = useProjects();
    const featuredProjects = projects.filter(project => project.featured).sort((a, b) => (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99));
    const otherProjects = projects.filter(project => !project.featured && !project.archived);

    // 회사명을 경력 데이터에서 가져와 이직 시 상태 문구가 함께 바뀌게 함
    const currentCareer = careers.find(career => career.active);

    return (
        <article className="portfolio-home">
            <section className="home-intro">
                <div className="home-byline">
                    <OptimizedImage src="/assets/images/kimgeonho/증명사진.png" alt="" sizes="40px" width="40" height="40" />
                    <p>Geonho Kim {currentCareer && <span>{t("pages.home.status", { company: t(`pages.profile.personalHistory.${currentCareer.company}`) })}</span>}</p>
                </div>
                <h1>{t("pages.home.headlineLine1")} <span>{t("pages.home.headlineLine2")}</span></h1>
                <div className="home-lead">
                    <p className="home-summary">{t("pages.home.summary")}</p>
                    <div className="home-actions">
                        {/* 실제 링크로 두어 Ctrl/가운데 클릭·크롤러·speculation rules 프리페치가 동작하게 하고, 일반 클릭만 탭 상태와 함께 이동 */}
                        <Link to={CONTACT} onClick={(e) => { if (isPlainLeftClick(e)) { e.preventDefault(); handlePushPath(CONTACT); } }} className="workbench-button workbench-button-primary">
                            <LuMail aria-hidden="true" /> {t("pages.home.getInTouch")}
                        </Link>
                        <Link to={RESUME} onClick={(e) => { if (isPlainLeftClick(e)) { e.preventDefault(); handlePushPath(RESUME); } }} className="workbench-button">
                            <LuFileText aria-hidden="true" /> {t("pages.home.viewResume")}
                        </Link>
                    </div>
                </div>
            </section>

            <HomeShowcase projects={featuredProjects} />

            <div className="home-split">
                {otherProjects.length > 0 && (
                    <section className="home-section" aria-labelledby="home-more-title">
                        <div className="home-section-head">
                            <h2 id="home-more-title">{t("pages.home.moreWork")}</h2>
                            <Link to={PROJECTS} className="home-more-link">{t("pages.projects.viewAll")} <LuArrowUpRight aria-hidden="true" /></Link>
                        </div>
                        <ul className="home-rows">
                            {otherProjects.map(project => (
                                <li key={project.id}>
                                    <Link className="home-row" to={projectPath(project)} viewTransition>
                                        <span className="home-row-title">{project.title}</span>
                                        <span className="home-row-desc">{project.description}</span>
                                        <LuArrowUpRight aria-hidden="true" />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
                {recentPosts.length > 0 && (
                    <section className="home-section" aria-labelledby="home-posts-title">
                        <div className="home-section-head">
                            <h2 id="home-posts-title">{t("pages.home.recentPosts")}</h2>
                            <Link to={BLOG} className="home-more-link">{t("pages.home.allPosts")} <LuArrowUpRight aria-hidden="true" /></Link>
                        </div>
                        <ul className="home-rows">
                            {recentPosts.map(post => (
                                <li key={post.slug}>
                                    <Link className="home-row home-row-post" to={`/blog/${post.slug}`}>
                                        <time className="home-row-date" dateTime={post.date}>{post.date}</time>
                                        <span lang="ko" className="home-row-title">{post.title}</span>
                                        <LuArrowUpRight aria-hidden="true" />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </div>
        </article>
    );
};
