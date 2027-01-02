import { BLOG, CHANGELOG, CONTACT, DEFAULT, NOW, PROFILE, PROJECTS, RESUME, routesPath, USES } from "../../../../routes/route";
import { useContext } from "react";
import { NavigationContext } from "../../../../context/NavigationContext";
import { useThemeStyle } from "../../../../hooks/useThemeStyle";
import { useHandlePushPath } from "../../../../hooks/useHandlePushPath";
import { useTranslation } from "react-i18next";
import { getFileIcon } from "../../../../constants/fileIcons";
import { useCheckedMobileSize } from "../../../../hooks/useCheckedMobileSize";

// 방문자가 주로 찾는 페이지를 위에, 부가 페이지를 아래에 묶음
const PRIMARY_PATHS: string[] = [DEFAULT, PROJECTS, BLOG, PROFILE, RESUME, CONTACT];
const SECONDARY_PATHS: string[] = [NOW, USES, CHANGELOG];
const pick = (paths: string[]) => paths.flatMap(path => routesPath.filter(route => route.path === path));

export const Folder = () => {
    const { selectedPathState, setSelectedNav } = useContext(NavigationContext);
    const { backgroundStyle, backgroundClass } = useThemeStyle();
    const handlePushPath = useHandlePushPath();
    const { t } = useTranslation();
    const isMobile = useCheckedMobileSize();

    const renderItem = (route: (typeof routesPath)[number]) => {
        const { Icon } = getFileIcon(route.path);
        // 글·프로젝트 상세를 볼 때도 어느 메뉴 안인지 보이게 함
        const isCurrent = selectedPathState.state === route.path || (route.path !== DEFAULT && selectedPathState.state.startsWith(`${route.path}/`));
        return (
            <li key={route.path}>
                <button
                    type="button"
                    onClick={() => { handlePushPath(route.path); if (isMobile) setSelectedNav(null); }}
                    aria-current={isCurrent ? "page" : undefined}
                    className={`${isCurrent ? "bg-sub-gary/20 font-semibold" : ""} w-full min-h-10 flex items-center px-3 text-foreground cursor-pointer text-sm hover:bg-primary/20 user-select-none gap-2.5 text-left`}
                >
                    <Icon aria-hidden="true" className={`w-4 h-4 flex-shrink-0 ${isCurrent ? "text-primary" : "text-muted"}`} />
                    <span className="truncate">{t(`routes.${route.name}`)}</span>
                </button>
            </li>
        );
    };

    return (
        <section
            className={`w-full flex flex-col ${backgroundClass} overflow-hidden`}
            style={backgroundStyle}
        >
            <header className="w-full h-10 px-3 flex items-center text-xs text-foreground overflow-hidden tracking-[1px]">
                {t("folder.title")}
            </header>
            <ul className="w-full">{pick(PRIMARY_PATHS).map(renderItem)}</ul>
            <h2 id="folder-more" className="mt-3 flex h-9 items-center border-t border-line px-3 text-xs text-muted">{t("folder.more")}</h2>
            <ul aria-labelledby="folder-more" className="w-full">{pick(SECONDARY_PATHS).map(renderItem)}</ul>
        </section>
    );
};
