import { useState } from "react";
import { useTranslation } from "react-i18next";
import { LuArrowUpRight } from "react-icons/lu";
import { Aside } from "../../components/aside/Aside";
import { Contents } from "../../components/contents/Contents";
import { Header } from "../../components/header/Header";
import { PageHeader } from "../../components/pageHeader/PageHeader";
import { REPO_PULLS_URL, useChangelog } from "../../hooks/useChangelog";
import { useSeoMeta } from "../../hooks/useSeoMeta";
import { CHANGE_TYPES, groupByMonth, type ChangeType } from "../../utils/changelog";

export const Changelog = () => {
    const { t, i18n } = useTranslation();
    const { entries, status } = useChangelog();
    const [filter, setFilter] = useState<ChangeType | "all">("all");
    useSeoMeta({ title: t("routes.changelog"), description: t("pages.changelog.description"), url: "/changelog" });

    const counts = Object.fromEntries(CHANGE_TYPES.map((type) => [type, entries.filter((entry) => entry.type === type).length]));
    const visible = filter === "all" ? entries : entries.filter((entry) => entry.type === filter);
    const monthFormat = new Intl.DateTimeFormat(i18n.language, { year: "numeric", month: "long" });
    const dayFormat = new Intl.DateTimeFormat(i18n.language, { month: "2-digit", day: "2-digit" });

    return (
        <>
            <Header />
            <Aside />
            <Contents>
                <section className="relative mx-auto w-full max-w-6xl px-2 pb-8 md:px-6">
                    <PageHeader
                        title={t("pages.changelog.title")}
                        description={t("pages.changelog.description")}
                        actions={
                            <a href={REPO_PULLS_URL} target="_blank" rel="noopener noreferrer" className="workbench-button">
                                {t("pages.changelog.viewOnGithub")}
                                <LuArrowUpRight aria-hidden="true" />
                            </a>
                        }
                    />

                    {status === "ready" && entries.length > 0 && (
                        <div className="changelog-filters" role="group" aria-label={t("pages.changelog.filterLabel")}>
                            {(["all", ...CHANGE_TYPES] as const).filter((type) => type === "all" || counts[type] > 0).map((type) => (
                                <button key={type} type="button" aria-pressed={filter === type} data-type={type} onClick={() => setFilter(type)}>
                                    {t(`pages.changelog.types.${type}`)}
                                    <span>{type === "all" ? entries.length : counts[type]}</span>
                                </button>
                            ))}
                        </div>
                    )}

                    {status === "loading" && <p className="changelog-status" aria-busy="true">{t("pages.changelog.loading")}</p>}
                    {status === "error" && (
                        <p className="changelog-status" role="alert">
                            {t("pages.changelog.error")}{" "}
                            <a href={REPO_PULLS_URL} target="_blank" rel="noopener noreferrer">{t("pages.changelog.viewOnGithub")}</a>
                        </p>
                    )}

                    {groupByMonth(visible).map((group) => (
                        <section key={group.month} className="changelog-month" aria-labelledby={`changelog-${group.month}`}>
                            <h2 id={`changelog-${group.month}`}>{monthFormat.format(new Date(`${group.month}-01T00:00:00`))}</h2>
                            {/* 왼쪽 세로줄과 점은 git 그래프처럼 흐름을 보여 주고, 점 색은 변경 종류를 나타냄 */}
                            <ol className="changelog-list">
                                {group.entries.map((entry) => (
                                    <li key={entry.number} data-type={entry.type}>
                                        <a href={entry.url} target="_blank" rel="noopener noreferrer">
                                            <time dateTime={entry.mergedAt}>{dayFormat.format(new Date(entry.mergedAt))}</time>
                                            <span className="changelog-type">{t(`pages.changelog.types.${entry.type}`)}</span>
                                            <span className="changelog-subject">
                                                {entry.subject}
                                                {entry.scope && <span className="changelog-scope">{entry.scope}</span>}
                                            </span>
                                            <span className="changelog-number">#{entry.number}</span>
                                        </a>
                                    </li>
                                ))}
                            </ol>
                        </section>
                    ))}
                </section>
            </Contents>
        </>
    );
};
