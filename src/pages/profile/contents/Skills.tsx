import { useTranslation } from "react-i18next";
import { useHandlePushPath } from "../../../hooks/useHandlePushPath";
import { PROJECTS } from "../../../routes/route";
import { SKILL_GROUPS } from "../skillData";

export const Skills = () => {
    const { t } = useTranslation();
    const navigate = useHandlePushPath();
    return <section className="profile-section" aria-labelledby="profile-skills">
        <h2 id="profile-skills">{t("pages.profile.skills")}</h2>
        <div className="skill-groups">
            {SKILL_GROUPS.map(group => <div key={group.title} className="skill-group">
                <h3>{group.title}</h3>
                <p className="skill-items">{group.items.join(", ")}</p>
                <p>{t(`pages.profile.skillEvidence.${group.description}`)}</p>
                {group.examples && <p>{t(`pages.profile.skillEvidence.${group.examples}`)}</p>}
            </div>)}
            <button type="button" className="profile-work-link" onClick={() => navigate(PROJECTS)}>{t("pages.home.viewProjects")}</button>
        </div>
    </section>;
};
