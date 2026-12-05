import { useFocusTrap } from "../../hooks/useFocusTrap";
import { useUiText } from "../../hooks/useUiText";
import { useContext, useEffect, useRef, useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { LayoutContext } from "../../context/LayoutContext";
import { NavigationContext } from "../../context/NavigationContext";
import { useThemeStyle } from "../../hooks/useThemeStyle";
import { useDragging } from "../../hooks/useDragging";
import { Navbar } from "./navbar/Navbar";
import { Folder } from "./contents/folder/Folder";
import { NavType, NAV_ITEMS } from "./constants/Nav.type";
import { Search } from "./contents/search/Search";
import { GitControl } from "./contents/gitControl/GitControl";
import { Bookmarks } from "./contents/bookmarks/Bookmarks";
import { Settings } from "./contents/settings/Settings";
import { useCheckedMobileSize } from "../../hooks/useCheckedMobileSize";
import { BLOG, DEFAULT, PROFILE, PROJECTS, RESUME } from "../../routes/route";
import { useHandlePushPath } from "../../hooks/useHandlePushPath";
import { isPlainLeftClick } from "../../utils/isPlainLeftClick";
import { Link } from "react-router-dom";
import { LuBookOpen, LuFileText, LuFolderKanban, LuHouse, LuMenu, LuMinus, LuPlus, LuUserRound } from "react-icons/lu";

const MOBILE_PRIMARY_NAV = [
    { path: DEFAULT, labelKey: "routes.home", Icon: LuHouse },
    { path: PROJECTS, labelKey: "routes.projects", Icon: LuFolderKanban },
    { path: BLOG, labelKey: "routes.blog", Icon: LuBookOpen },
    { path: PROFILE, labelKey: "routes.profile", Icon: LuUserRound },
    // 채용 담당자 동선상 이력서를 1-depth 로 노출 — 연락처는 도구 시트(탐색기)·홈 CTA 로 접근
    { path: RESUME, labelKey: "routes.resume", Icon: LuFileText },
] as const;

export const Aside = () => {
    const uiText = useUiText();
    const { layoutState, setLayoutState } = useContext(LayoutContext);
    const { selectedNav, setSelectedNav, selectedPathState } = useContext(NavigationContext);
    const { backgroundStyle, backgroundClass } = useThemeStyle();
    const [displayedNav, setDisplayedNav] = useState(selectedNav);
    useEffect(() => {
        const timer = setTimeout(() => setDisplayedNav(selectedNav), selectedNav ? 0 : 260);
        return () => clearTimeout(timer);
    }, [selectedNav]);
    const asideRef = useRef<HTMLDivElement>(null);
    const prevSelectedNavRef = useRef(selectedNav);
    const handleMouseDown = useDragging({ targetRef: asideRef, type: "sidebar" });
    const stepSidebarWidth = (delta: number) =>
        setLayoutState(previous => ({ ...previous, resizeSidebarWidth: Math.max(250, Math.min(600, window.innerWidth - 320, previous.resizeSidebarWidth + delta)) }));
    const isMobileSize = useCheckedMobileSize();
    const { t } = useTranslation();
    const handlePushPath = useHandlePushPath();
    const sheetRef = useFocusTrap(isMobileSize && Boolean(selectedNav && displayedNav));
    const dragState = useRef({ startY: 0, currentY: 0, dragging: false });
    const handleSheetDragStart = useCallback((e: React.PointerEvent) => {
        dragState.current = { startY: e.clientY, currentY: 0, dragging: true };
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        // 드래그 중 transition 제거 (즉각 반응)
        if (sheetRef.current) {
            sheetRef.current.style.transition = "none";
        }
    }, [sheetRef]);

    const handleSheetDragMove = useCallback((e: React.PointerEvent) => {
        if (!dragState.current.dragging) return;
        const delta = Math.max(0, e.clientY - dragState.current.startY);
        dragState.current.currentY = delta;
        if (sheetRef.current) {
            sheetRef.current.style.transform = `translateY(${delta}px)`;
        }
    }, [sheetRef]);

    const handleSheetDragEnd = useCallback(() => {
        if (!dragState.current.dragging) return;
        dragState.current.dragging = false;
        const delta = dragState.current.currentY;

        if (!sheetRef.current) return;

        if (delta > 80) {
            // 현재 위치에서 아래로 완전히 내려가며 닫기
            sheetRef.current.style.transition = "transform 300ms ease-in-out";
            sheetRef.current.style.transform = "translateY(100%)";
            setTimeout(() => {
                setSelectedNav(null);
                if (sheetRef.current) {
                    sheetRef.current.style.transition = "";
                    sheetRef.current.style.transform = "";
                }
            }, 300);
        } else {
            // 스냅백
            sheetRef.current.style.transition = "transform 300ms ease-in-out";
            sheetRef.current.style.transform = "translateY(0)";
            setTimeout(() => {
                if (sheetRef.current) {
                    sheetRef.current.style.transition = "";
                    sheetRef.current.style.transform = "";
                }
            }, 300);
        }
    }, [setSelectedNav, sheetRef]);

    const handleClickNav = (nav: NavType) => {
        if (selectedNav === nav) {
            setSelectedNav(null);
        } else {
            setSelectedNav(nav);
        }
    };

    const NAVBAR_WIDTH = 40;
    const CONTENT_WIDTH = 210;

    useEffect(() => {
        if (!isMobileSize) return;
        document.body.style.overflow = selectedNav ? "hidden" : "";
        return () => {
            document.body.style.overflow = "";
        };
    }, [selectedNav, isMobileSize]);

    useEffect(() => {
        if (isMobileSize) {
            setLayoutState((prev) => ({
                ...prev,
                resizeSidebarWidth: 0,
            }));
            return;
        }
        // 숨긴 상태에서 단축키 등으로 패널을 새로 열면 숨김 해제 (mount 시점의 기존 값은 '새로 연 것'이 아님)
        const openedNow = Boolean(selectedNav) && selectedNav !== prevSelectedNavRef.current;
        prevSelectedNavRef.current = selectedNav;
        // 페이지마다 Aside 가 새로 mount 되므로, 고정값으로 덮어쓰지 않고 사용자가 조절한 펼친 너비를 보존·복원
        // 숨김(Ctrl+B) → 0, 패널 열림 → 펼친 너비, 닫힘 → 액티비티 바 너비
        setLayoutState((prev) => {
            if (openedNow && prev.sidebarHidden) prev = { ...prev, sidebarHidden: false };
            const isExpanded = prev.resizeSidebarWidth > NAVBAR_WIDTH;
            const expandedSidebarWidth = isExpanded ? prev.resizeSidebarWidth : prev.expandedSidebarWidth;
            const width = prev.sidebarHidden ? 0 : selectedNav ? expandedSidebarWidth ?? NAVBAR_WIDTH + CONTENT_WIDTH : NAVBAR_WIDTH;
            if (width === prev.resizeSidebarWidth && expandedSidebarWidth === prev.expandedSidebarWidth && !openedNow) return prev;
            return { ...prev, resizeSidebarWidth: width, expandedSidebarWidth };
        });
    }, [selectedNav, isMobileSize, layoutState.sidebarHidden, setLayoutState]);

    useEffect(() => {
        if (isMobileSize) {
            setSelectedNav(null);
        }
    }, [isMobileSize, setSelectedNav]);

    useEffect(() => {
        if (!isMobileSize || !selectedNav || !displayedNav) return;
        const elements = Array.from(document.querySelectorAll<HTMLElement>('#main-content, #detail-content, header[role="banner"], #main-navigation'));
        const previous = elements.map(element => element.inert);
        for (const element of elements) element.inert = true;
        return () => elements.forEach((element, index) => { element.inert = previous[index]; });
    }, [isMobileSize, selectedNav, displayedNav]);

    // ── 모바일: 하단 네비 + 바텀시트 ──────────────────────────────
    if (isMobileSize) {
        return (
            <>
                {displayedNav && (
                    <>
                        <div
                            aria-hidden="true"
                            className={`fixed inset-0 z-40 bg-[#0c1018]/50 transition-opacity duration-250 ${selectedNav ? "opacity-100" : "pointer-events-none opacity-0"}`}
                            onClick={() => setSelectedNav(null)}
                        />

                        {/* dialog 컨테이너에서 Escape로 닫기 위한 키 핸들러이므로 상호작용 요소 규칙 대상이 아님 */}
                        {/* eslint-disable-next-line jsx-a11y-x/no-noninteractive-element-interactions */}
                        <div
                            ref={sheetRef}
                            role="dialog" aria-modal="true" aria-label={t("routes.tools")} tabIndex={-1}
                            aria-hidden={!selectedNav} inert={!selectedNav}
                            onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setSelectedNav(null); } }}
                            className={[
                                "fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] left-0 right-0 z-50 flex flex-col",
                                "sidebar-sheet transition-[transform,opacity] duration-250 ease-out",
                                selectedNav ? "translate-y-0 opacity-100" : "translate-y-full opacity-0 pointer-events-none",
                                backgroundClass,
                                "rounded-t-2xl border-t border-sub-gary/30",
                            ].join(" ")}
                            style={{
                                maxHeight: "65dvh",
                                minHeight: "30dvh",
                                ...backgroundStyle,
                            }}
                        >
                    <button type="button" className="workbench-button self-end mr-3 mt-3" onClick={() => setSelectedNav(null)}>{t("accessibility.close")}</button>
                    {/* 열린 상태에서만 표시하는 핸들 바 */}
                        <div
                            className="flex justify-center pt-3 pb-2 shrink-0 cursor-grab active:cursor-grabbing touch-none select-none"
                            onPointerDown={handleSheetDragStart}
                            onPointerMove={handleSheetDragMove}
                            onPointerUp={handleSheetDragEnd}
                            onPointerCancel={handleSheetDragEnd}
                        >
                            <div className="w-10 h-1 rounded-full bg-sub-gary/50" />
                        </div>

                        <div className="flex gap-1 overflow-x-auto border-b border-sub-gary/20 px-3 pb-2 scrolls">
                            {NAV_ITEMS.map((item) => (
                                <button
                                    key={item.type}
                                    type="button"
                                    onClick={() => setSelectedNav(item.type)}
                                    className={`min-h-10 shrink-0 rounded-lg px-3 text-xs font-medium transition-colors ${
                                        selectedNav === item.type
                                            ? "bg-primary/15 text-primary"
                                            : "text-muted hover:bg-foreground/5 hover:text-foreground"
                                    }`}
                                >
                                    {t(item.labelKey)}
                                </button>
                            ))}
                        </div>

                    {/* 콘텐츠 */}
                    <div className="flex-1 overflow-y-auto overflow-x-hidden">
                        {displayedNav === NavType.FOLDER && <Folder />}
                        {displayedNav === NavType.GIT_CONTROL && <GitControl />}
                        {displayedNav === NavType.SEARCH && <Search />}
                        {displayedNav === NavType.BOOKMARKS && <Bookmarks />}
                        {displayedNav === NavType.SETTINGS && <Settings />}
                    </div>
                        </div>
                    </>
                )}

                {/* 하단 네비게이션 바 */}
                <nav
                    id="main-navigation"
                    tabIndex={-1}
                    className={[
                        // 홈 인디케이터(iOS) 위로 띄움
                        "fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-0 right-0 z-50 mx-auto grid h-14 w-[95%] grid-cols-6 items-center rounded-2xl",
                        "border-t border-sub-gary/30",
                        backgroundClass,
                    ].join(" ")}
                    style={backgroundStyle}
                    aria-label={uiText("모바일 하단 네비게이션")}
                >
                    {MOBILE_PRIMARY_NAV.map((item) => (
                        <Link
                            to={item.path}
                            key={item.path}
                            onClick={(e) => {
                                if (!isPlainLeftClick(e)) return;
                                e.preventDefault();
                                setSelectedNav(null);
                                handlePushPath(item.path);
                            }}
                            className={[
                                "flex min-w-0 flex-col items-center justify-center",
                                "min-h-11 h-full flex-1 gap-1",
                                "transition-colors",
                                selectedPathState.state === item.path ||
                                (item.path !== DEFAULT && selectedPathState.state.startsWith(`${item.path}/`))
                                    ? "text-primary"
                                    : "text-muted hover:text-foreground",
                            ].join(" ")}
                            aria-label={t(item.labelKey)}
                            aria-current={
                                selectedPathState.state === item.path ||
                                (item.path !== DEFAULT && selectedPathState.state.startsWith(`${item.path}/`))
                                    ? "page"
                                    : undefined
                            }
                        >
                            <item.Icon className="h-5 w-5" />
                            <span className="text-2xs leading-none">{t(item.labelKey)}</span>
                        </Link>
                    ))}
                    <button
                        type="button"
                        onClick={() => setSelectedNav((current) => current ?? NavType.FOLDER)}
                        className={`flex min-h-11 h-full min-w-0 flex-col items-center justify-center gap-1 transition-colors ${
                            selectedNav ? "text-primary" : "text-muted hover:text-foreground"
                        }`}
                        aria-label={t("routes.tools")}
                        aria-expanded={Boolean(selectedNav)}
                    >
                        <LuMenu className="h-5 w-5" />
                        <span className="text-2xs leading-none">{t("routes.tools")}</span>
                    </button>
                </nav>

            </>
        );
    }

    // ── 데스크톱: 기존 사이드바 ───────────────────────────────────
    return (
        <>
        <nav
            id="main-navigation"
            role="navigation"
            aria-label={t("accessibility.mainNavigation")}
            tabIndex={-1}
            ref={asideRef}
            style={{
                width: layoutState.resizeSidebarWidth,
                ...backgroundStyle,
            }}
            className={`desktop-sidebar translate-x-0 absolute left-0 top-0 h-dvh ${backgroundClass} flex z-20`}
        >
            <Navbar selectedNav={selectedNav} onClickNav={handleClickNav} />

            {displayedNav && (
                <div aria-hidden={!selectedNav} inert={!selectedNav} className={`sidebar-panel min-w-[210px] flex-1 overflow-hidden transition-opacity duration-200 ${selectedNav ? "opacity-100" : "opacity-0"}`}>
                    {displayedNav === NavType.FOLDER && <Folder />}
                    {displayedNav === NavType.GIT_CONTROL && <GitControl />}
                    {displayedNav === NavType.SEARCH && <Search />}
                    {displayedNav === NavType.BOOKMARKS && <Bookmarks />}
                    {displayedNav === NavType.SETTINGS && <Settings />}
                </div>
            )}

            {selectedNav && (
                <>
                {/* 포커스 가능한 separator는 ARIA window splitter 패턴의 상호작용 위젯이므로 tabIndex/키 핸들러가 필요함 */}
                {/* eslint-disable-next-line jsx-a11y-x/no-noninteractive-element-interactions */}
                <div
                    role="separator"
                    // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
                    tabIndex={0}
                    aria-valuenow={layoutState.resizeSidebarWidth} aria-valuemin={250} aria-valuemax={600}
                    onKeyDown={event => {
                        const delta = event.shiftKey ? 50 : 10;
                        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
                        event.preventDefault();
                        setLayoutState(previous => ({ ...previous, resizeSidebarWidth: Math.max(250, Math.min(600, window.innerWidth - 320, event.key === "Home" ? 250 : event.key === "End" ? 600 : previous.resizeSidebarWidth + (event.key === "ArrowLeft" ? -delta : delta))) }));
                    }}
                    aria-label={uiText("사이드바 너비 조절")}
                    aria-orientation="vertical"
                    className={[
                        "group absolute top-0 right-0 z-10 h-full",
                        "w-5 md:w-2",
                        "bg-linear-to-l from-slate-900/10 to-transparent",
                        "hover:from-primary/15 active:from-primary/25",
                        "transition-colors duration-200",
                        "touch-none select-none",
                        "cursor-col-resize",
                        "flex items-center justify-center",
                    ].join(" ")}
                    style={{
                        WebkitTapHighlightColor: "transparent",
                        touchAction: "none",
                    }}
                    onPointerDown={handleMouseDown}
                >
                    {/* grip dots */}
                    <div className="flex flex-col gap-1.5 opacity-40 group-hover:opacity-90 transition-opacity duration-200">
                        <span className="block h-1 w-1 rounded-full bg-slate-300 group-hover:bg-primary transition-colors duration-200" />
                        <span className="block h-1 w-1 rounded-full bg-slate-300 group-hover:bg-primary transition-colors duration-200" />
                        <span className="block h-1 w-1 rounded-full bg-slate-300 group-hover:bg-primary transition-colors duration-200" />
                    </div>
                </div>
                {/* 드래그 없이 포인터 클릭만으로 너비 조절 (WCAG 2.5.7) */}
                <div className="absolute bottom-3 right-3 z-10 flex flex-col gap-1">
                    <button
                        type="button"
                        onClick={() => stepSidebarWidth(50)}
                        aria-label={uiText("사이드바 넓히기")}
                        title={uiText("사이드바 넓히기")}
                        className="flex h-6 w-6 items-center justify-center rounded text-muted hover:bg-foreground/10 hover:text-foreground cursor-pointer"
                    >
                        <LuPlus aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                    <button
                        type="button"
                        onClick={() => stepSidebarWidth(-50)}
                        aria-label={uiText("사이드바 좁히기")}
                        title={uiText("사이드바 좁히기")}
                        className="flex h-6 w-6 items-center justify-center rounded text-muted hover:bg-foreground/10 hover:text-foreground cursor-pointer"
                    >
                        <LuMinus aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                </div>
                </>
            )}
        </nav>
        </>
    );
};
