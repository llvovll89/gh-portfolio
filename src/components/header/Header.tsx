import { useTranslation } from "react-i18next";
import { useUiText } from "../../hooks/useUiText";
import { pathFileName } from "../../utils/safeDecode";
import { VscLayoutSidebarLeft } from "react-icons/vsc";
import { Link, useNavigate, useLocation, matchPath } from "react-router-dom";
import { routesPath } from "../../routes/route";
import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { LayoutContext } from "../../context/LayoutContext";
import { NavigationContext } from "../../context/NavigationContext";
import { useThemeStyle } from "../../hooks/useThemeStyle";
import { Theme } from "./theme/Theme";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { useRedirectionPage } from "../../hooks/useRedirectionPage";
import { useCheckedMobileSize } from "../../hooks/useCheckedMobileSize";
import { LAYOUT_CONSTANTS } from "../../constants/layout";
import { getFileIcon } from "../../constants/fileIcons";
import { formatKeyCombo } from "../../constants/keyboardConstants";
import { KeyboardShortcutId } from "../../types/Keyboard.types";
import { getShortcut } from "../../utils/shortcutConfig";
import { Breadcrumb } from "../breadcrumb/Breadcrumb";

const HeaderClock = () => {
    const [currentTime, setCurrentTime] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const hours = currentTime.getHours().toString().padStart(2, "0");
    const minutes = currentTime.getMinutes().toString().padStart(2, "0");

    return (
        <div className="h-full px-2 sm:px-3 md:px-4 flex items-center text-foreground font-bold text-xs sm:text-sm select-none border-l border-sub-gary/10 user-select-none">
            {hours}:{minutes}
        </div>
    );
};

export const Header = () => {
    const uiText = useUiText();
    const { t } = useTranslation();
    const { layoutState, setLayoutState } = useContext(LayoutContext);
    const { selectedPathState, setSelectedPathState, setClosedTabs, pinnedTabs, setPinnedTabs } = useContext(NavigationContext);
    const { backgroundStyle, backgroundClass, isDark } = useThemeStyle();

    const navigate = useNavigate();
    const location = useLocation();
    const [isFullscreen, setIsFullscreen] = useState(false);
    const isMobileSize = useCheckedMobileSize();

    useRedirectionPage();

    // 풀스크린 상태 감지
    useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullscreen(!!document.fullscreenElement);
        };

        document.addEventListener("fullscreenchange", handleFullscreenChange);
        return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
    }, []);

    const openSidebar = () => {
        setLayoutState((prev) => ({ ...prev, sidebarHidden: false }));
        // 누른 버튼은 곧 사라지므로 키보드 포커스를 열린 사이드바로 옮김
        document.getElementById("main-navigation")?.focus({ preventScroll: true });
    };

    // 풀스크린 토글 함수
    const toggleFullscreen = useCallback(() => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch((err: Error) => {
                console.error(`풀스크린 전환 실패: ${err.message}`);
            });
        } else {
            void document.exitFullscreen();
        }
    }, []);

    // 전역에서 접근 가능하도록 window 객체에 저장 (F11 단축키 브릿지)
    useEffect(() => {
        window.toggleFullscreen = toggleFullscreen;
        return () => {
            delete window.toggleFullscreen;
        };
    }, [toggleFullscreen]);

    // 현재 URL과 탭 선택 상태를 동기화 (동적 라우트 포함)
    useEffect(() => {
        const matchedRoute = routesPath.find(
            (route) =>
                route.path !== "*" &&
                Boolean(matchPath({ path: route.path, end: true }, location.pathname)),
        );

        const nextPath = matchedRoute ? location.pathname : undefined;
        if (!nextPath) return;

        setSelectedPathState((prev) => {
            const hasPath = prev.list.includes(nextPath);
            const nextList = hasPath ? prev.list : [...prev.list, nextPath];

            if (hasPath && prev.state === nextPath) {
                return prev;
            }

            return {
                ...prev,
                list: nextList,
                state: nextPath,
            };
        });
    }, [location.pathname, setSelectedPathState]);

    // 탭이 많아져 가로 스크롤이 생겨도 현재 탭이 항상 보이도록 이동
    useEffect(() => {
        document.querySelector('#header-tabs li:has([aria-current="page"])')?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }, [selectedPathState.state]);

    const selectedStyle = (path: string) => {
        return {
            bgColor: selectedPathState.state === path ? "bg-sub-gary/20" : "",
        };
    };

    const orderedTabs = useMemo(() => {
        const pinnedSet = new Set(pinnedTabs);
        const pinned = selectedPathState.list.filter((path) => pinnedSet.has(path));
        const rest = selectedPathState.list.filter((path) => !pinnedSet.has(path));
        return [...pinned, ...rest];
    }, [pinnedTabs, selectedPathState.list]);

    const togglePinPath = (path: string) => {
        setPinnedTabs((prev) =>
            prev.includes(path)
                ? prev.filter((p) => p !== path)
                : [path, ...prev],
        );
    };

    const handleClosePAth = (path: string) => {
        if (location.pathname === path) {
            const remaining = selectedPathState.list.filter(item => item !== path);
            const index = selectedPathState.list.indexOf(path);
            void navigate(remaining[Math.max(0, index - 1)] ?? "/");
        }
        setClosedTabs((prev) => [...prev, path]);
        setPinnedTabs((prev) => prev.filter((p) => p !== path));

        setSelectedPathState((prev) => {
            const idx = prev.list.indexOf(path);
            const newList = prev.list.filter((p) => p !== path);

            if (prev.state !== path) {
                return {
                    ...prev,
                    list: newList,
                };
            }

            let newState: string;

            if (newList.length === 0) {
                newState = "";
            } else if (idx > 0) {
                newState = newList[idx - 1]; // 왼쪽
            } else {
                newState = newList[0]; // 오른쪽
            }

            return {
                ...prev,
                list: newList,
                state: newState,
            };
        });
    };

    return (
        <>
            <header
                role="banner"
                className={`${backgroundClass} absolute top-0 right-0 ${isMobileSize ? "h-[45px]" : "h-10"} border-b border-sub-gary/10 flex items-center justify-between z-20 overflow-x-auto scrolls`}
                style={{
                    width: `calc(100% - ${isMobileSize ? LAYOUT_CONSTANTS.MOBILE_SIDEBAR_WIDTH : layoutState.resizeSidebarWidth}px)`,
                    ...backgroundStyle,
                }}
            >
                {/* 모바일 로고 */}
                {isMobileSize && (
                    <Link
                        to="/"
                        className="flex items-center h-full px-3 shrink-0 border-r border-sub-gary/20"
                        aria-label={uiText("홈으로")}
                    >
                        <img
                            src={`/assets/logo/GH_logo_small_${isDark ? "white" : "black"}.png`}
                            alt=""
                            className="h-5 w-auto object-contain"
                        />
                    </Link>
                )}

                {/* 숨긴 상태는 새로고침해도 유지되므로, 단축키를 몰라도 되돌릴 수 있게 함 */}
                {!isMobileSize && layoutState.sidebarHidden && (
                    <button
                        type="button"
                        onClick={openSidebar}
                        className="flex h-full w-10 shrink-0 items-center justify-center cursor-pointer hover:bg-sub-gary/20 text-muted hover:text-foreground transition-colors border-r border-sub-gary/30"
                        title={`${t("accessibility.openSidebar")} (${formatKeyCombo(getShortcut(KeyboardShortcutId.TOGGLE_SIDEBAR))})`}
                        aria-label={t("accessibility.openSidebar")}
                    >
                        <VscLayoutSidebarLeft aria-hidden="true" className="w-4 h-4" />
                    </button>
                )}

                <ul
                    id="header-tabs"
                    tabIndex={-1}
                    aria-label={t("accessibility.tabs")}
                    className={`tab-strip flex items-center h-full flex-1 overflow-x-auto`}
                    // 스크롤바를 숨긴 대신 세로 휠로도 탭을 가로 스크롤 (VS Code 탭 바와 같은 동작)
                    onWheel={(event) => { if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) event.currentTarget.scrollLeft += event.deltaY; }}
                >
                    {(isMobileSize
                        ? orderedTabs.filter((path) => path === selectedPathState.state)
                        : orderedTabs
                    ).map((path) => {
                        const matched = routesPath.find((r) => r.path !== "*" && matchPath({ path: r.path, end: true }, path));
                        const route = matched ? { ...matched, path, name: matched.path.includes(":") ? (pathFileName(path) || matched.name) : matched.name } : undefined;
                        if (!matched || !route) return null;
                        const isPinned = pinnedTabs.includes(route.path);
                        const { Icon, colorClass, extension } = getFileIcon(matched.path);
                        return (
                            <li
                                key={route.path}
                                className={`${selectedStyle(route.path).bgColor
                                    } shrink-0 sm:min-w-24 md:min-w-30 w-max max-w-60 h-full border-r text-foreground border-sub-gary/30 text-2xs sm:text-[12px] md:text-[13px] flex items-center cursor-pointer user-select-none gap-1 justify-center px-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 focus-visible:ring-inset`}
                            >
                                <Icon aria-hidden="true" className={`w-3.5 h-3.5 shrink-0 ${colorClass}`} />
                                <Link to={route.path} title={route.name} aria-current={selectedPathState.state === route.path ? "page" : undefined} className="h-full min-w-0 flex-1 focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-[-2px]">
                                    <span className="h-full flex items-center whitespace-nowrap overflow-hidden text-ellipsis">
                                        {route.name}{extension}
                                    </span>
                                </Link>

                                <button
                                    onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        togglePinPath(route.path);
                                    }}
                                    aria-label={t(isPinned ? "tabs.unpin" : "tabs.pin", { name: route.name })}
                                    className={`hidden sm:flex h-full min-w-6 px-1 items-center justify-center cursor-pointer rounded transition-colors shrink-0 ${isPinned ? "text-primary" : "text-muted hover:text-foreground"}`}
                                    title={isPinned ? uiText("고정 해제") : uiText("탭 고정")}
                                >
                                    <span className="text-2xs sm:text-xs">
                                        {isPinned ? "★" : "☆"}
                                    </span>
                                </button>

                                <button
                                    onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        handleClosePAth(route.path);
                                    }}
                                    aria-label={t("tabs.close", { name: route.name })}
                                    className="hidden sm:flex h-full px-1.5 items-center justify-center cursor-pointer hover:bg-sub-gary/30 rounded transition-colors shrink-0"
                                    title={uiText("닫기")}
                                >
                                    <svg aria-hidden="true"
                                        width="10"
                                        height="10"
                                        className="sm:w-3 sm:h-3"
                                        viewBox="0 0 16 16"
                                        fill="none"
                                        xmlns="http://www.w3.org/2000/svg"
                                    >
                                        <path
                                            d="M12 4L4 12M4 4L12 12"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                            strokeLinecap="round"
                                        />
                                    </svg>
                                </button>
                            </li>
                        );
                    })}
                </ul>

                {/* 우측 컨트롤 버튼들 */}
                <div className="flex items-center h-full border-l border-sub-gary/10 shrink-0">
                    {/* 뒤로 가기 버튼 */}
                    <button
                        onClick={() => { void navigate(-1); }}
                        className="hidden sm:flex h-full px-3 sm:px-2 items-center justify-center cursor-pointer hover:bg-sub-gary/20 text-muted hover:text-foreground transition-colors"
                        title={uiText("뒤로 가기")}
                        aria-label={uiText("뒤로 가기")}
                    >
                        <svg
                            aria-hidden="true"
                            width="14"
                            height="14"
                            className="sm:w-4 sm:h-4"
                            viewBox="0 0 16 16"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                        >
                            <path
                                d="M10 12L6 8L10 4"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                    </button>

                    {/* 앞으로 가기 버튼 - 모바일에서 숨김 */}
                    <button
                        onClick={() => { void navigate(1); }}
                        className="hidden sm:flex h-full px-3 sm:px-2 items-center justify-center cursor-pointer hover:bg-sub-gary/20 text-muted hover:text-foreground transition-colors border-l border-sub-gary/10"
                        title={uiText("앞으로 가기")}
                        aria-label={uiText("앞으로 가기")}
                    >
                        <svg
                            aria-hidden="true"
                            width="14"
                            height="14"
                            className="sm:w-4 sm:h-4"
                            viewBox="0 0 16 16"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                        >
                            <path
                                d="M6 12L10 8L6 4"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                    </button>

                    {/* 새로고침 버튼 */}
                    <button
                        onClick={() => { void navigate(0); }}
                        className="hidden sm:flex h-full px-3 sm:px-2 items-center justify-center cursor-pointer hover:bg-sub-gary/20 text-muted hover:text-foreground transition-colors border-l border-sub-gary/10"
                        title={uiText("새로고침")}
                        aria-label={uiText("새로고침")}
                    >
                        <svg
                            aria-hidden="true"
                            width="14"
                            height="14"
                            className="sm:w-4 sm:h-4"
                            viewBox="0 0 16 16"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                        >
                            <path
                                d="M14 8C14 11.3137 11.3137 14 8 14C4.68629 14 2 11.3137 2 8C2 4.68629 4.68629 2 8 2C9.84954 2 11.5 2.87868 12.5607 4.25M12.5607 4.25V2M12.5607 4.25H10.5"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                    </button>

                    {/* 풀스크린 토글 버튼 - 모바일에서 숨김 */}
                    <button
                        onClick={toggleFullscreen}
                        className="hidden md:flex h-full items-center justify-center px-1.5 sm:px-2 cursor-pointer hover:bg-sub-gary/20 text-muted hover:text-foreground transition-colors border-l border-sub-gary/10"
                        title={isFullscreen ? uiText("전체 화면 종료 (F11)") : uiText("전체 화면 (F11)")}
                        aria-label={isFullscreen ? uiText("전체 화면 종료 (F11)") : uiText("전체 화면 (F11)")}
                    >
                        {isFullscreen ? (
                            <svg
                                aria-hidden="true"
                                width="14"
                                height="14"
                                className="sm:w-4 sm:h-4"
                                viewBox="0 0 16 16"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                            >
                                <path
                                    d="M6 2H3C2.44772 2 2 2.44772 2 3V6M10 14H13C13.5523 14 14 13.5523 14 13V10M14 6V3C14 2.44772 13.5523 2 13 2H10M2 10V13C2 13.5523 2.44772 14 3 14H6"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                    strokeLinecap="round"
                                />
                            </svg>
                        ) : (
                            <svg
                                aria-hidden="true"
                                width="14"
                                height="14"
                                className="sm:w-4 sm:h-4"
                                viewBox="0 0 16 16"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                            >
                                <path
                                    d="M2 6V3C2 2.44772 2.44772 2 3 2H6M14 10V13C14 13.5523 13.5523 14 13 14H10M10 2H13C13.5523 2 14 2.44772 14 3V6M6 14H3C2.44772 14 2 13.5523 2 13V10"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                    strokeLinecap="round"
                                />
                            </svg>
                        )}
                    </button>

                    {/* 언어 전환 */}
                    <LanguageSwitcher />

                    {/* 플로팅 버튼은 본문 콘텐츠를 가려 헤더 안에 둠 */}
                    <Theme />

                    {/* 시계 */}
                    {!isMobileSize && <HeaderClock />}
                </div>
            </header>

            <Breadcrumb />
        </>
    );
};
