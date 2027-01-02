import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import type { IconType } from "react-icons";
import { LuArrowRight, LuArrowUpRight, LuBriefcase, LuFolderKanban, LuGitMerge, LuPenLine } from "react-icons/lu";
import { Aside } from "../../components/aside/Aside";
import { Contents } from "../../components/contents/Contents";
import { Header } from "../../components/header/Header";
import { PageHeader } from "../../components/pageHeader/PageHeader";
import { useChangelog } from "../../hooks/useChangelog";
import { useHandlePushPath } from "../../hooks/useHandlePushPath";
import { useSeoMeta } from "../../hooks/useSeoMeta";
import { isPlainLeftClick } from "../../utils/isPlainLeftClick";
import { loadPosts } from "../../utils/loadPosts";
import { careers } from "../profile/careerData";
import { projectPath, useProjects } from "../projects/useProjects";
import { CHANGELOG, PROFILE } from "../../routes/route";

type Row = { key: string; icon: IconType; title: string; detail: string; to: string; external?: boolean };

// 이 페이지는 손으로 적는 대신 실제 데이터(경력·프로젝트·블로그·PR)에서 만들어, 새 작업이 생기면 저절로 최신 상태가 됨
const RECENT_POSTS = loadPosts().filter((post) => post.category !== "Notes").slice(0, 3);

export const Now = () => {
    const { t, i18n } = useTranslation();
    const handlePushPath = useHandlePushPath();
    const projects = useProjects();
    const { entries, status } = useChangelog();
    useSeoMeta({ title: t("routes.now"), description: t("pages.now.description"), url: "/now" });

    const dayFormat = new Intl.DateTimeFormat(i18n.language, { year: "numeric", month: "short", day: "numeric" });
    const job = careers.find((career) => career.active);

    const sections: { id: string; title: string; rows: Row[]; footer?: ReactNode }[] = [
        {
            id: "work",
            title: t("pages.now.work"),
            rows: job ? [{ key: job.company, icon: LuBriefcase, title: t(`pages.profile.personalHistory.${job.company}`), detail: `${job.position} · ${job.period}`, to: PROFILE }] : [],
        },
        {
            id: "building",
            title: t("pages.now.building"),
            rows: projects.filter((project) => !project.archived).slice(0, 2).map((project) => ({
                key: project.slug, icon: LuFolderKanban, title: project.title, detail: project.description, to: projectPath(project),
            })),
        },
        {
            id: "writing",
            title: t("pages.now.writing"),
            rows: RECENT_POSTS.map((post) => ({
                key: post.slug, icon: LuPenLine, title: post.title, detail: dayFormat.format(new Date(post.date)), to: `/blog/${encodeURIComponent(post.slug)}`,
            })),
        },
        {
            id: "site",
            title: t("pages.now.site"),
            rows: entries.slice(0, 3).map((entry) => ({
                key: String(entry.number), icon: LuGitMerge, title: entry.subject, detail: `#${entry.number} · ${dayFormat.format(new Date(entry.mergedAt))}`, to: entry.url, external: true,
            })),
            footer: status === "error" ? <p className="uses-note">{t("pages.changelog.error")}</p> : undefined,
        },
    ];

    const rowContent = (row: Row) => (
        <>
            <row.icon aria-hidden="true" focusable="false" />
            <span><strong>{row.title}</strong><span>{row.detail}</span></span>
            {row.external ? <LuArrowUpRight aria-hidden="true" /> : <LuArrowRight aria-hidden="true" />}
        </>
    );

    return (
        <>
            <Header />
            <Aside />
            <Contents>
                <section className="now-page relative mx-auto w-full max-w-6xl px-2 pb-8 md:px-6">
                    <PageHeader title={t("pages.now.title")} description={t("pages.now.description")} />
                    {sections.map((section) => (
                        <section key={section.id} className="uses-group" aria-labelledby={`now-${section.id}`}>
                            <h2 id={`now-${section.id}`}>{section.title}</h2>
                            {section.id === "site" && status === "loading" && <p aria-busy="true">{t("pages.changelog.loading")}</p>}
                            {section.rows.length > 0 && (
                                <ul className="uses-list now-list">
                                    {section.rows.map((row) => (
                                        <li key={row.key}>
                                            {row.external ? (
                                                <a href={row.to} target="_blank" rel="noopener noreferrer" className="uses-item">{rowContent(row)}</a>
                                            ) : (
                                                <Link to={row.to} className="uses-item" onClick={(e) => { if (!isPlainLeftClick(e)) return; e.preventDefault(); handlePushPath(row.to); }}>
                                                    {rowContent(row)}
                                                </Link>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            )}
                            {section.footer}
                            {section.id === "site" && (
                                <Link to={CHANGELOG} className="now-more" onClick={(e) => { if (!isPlainLeftClick(e)) return; e.preventDefault(); handlePushPath(CHANGELOG); }}>
                                    {t("pages.now.allChanges")}
                                </Link>
                            )}
                        </section>
                    ))}
                    <p className="uses-note">
                        {t("pages.now.inspiredBy")}{" "}
                        <a href="https://nownownow.com/about" target="_blank" rel="noopener noreferrer">nownownow.com</a>
                    </p>
                </section>
            </Contents>
        </>
    );
};
