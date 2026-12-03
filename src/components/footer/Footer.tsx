import { useUiText } from "../../hooks/useUiText";
import { useCallback, useContext, useEffect, useEffectEvent, useRef, useState } from "react";
import { LayoutContext } from "../../context/LayoutContext";
import { useThemeStyle } from "../../hooks/useThemeStyle";
import { useDragging } from "../../hooks/useDragging";
import { Cli } from "./cli/Cli";
import { useCheckedMobileSize } from "../../hooks/useCheckedMobileSize";
import { LAYOUT_CONSTANTS } from "../../constants/layout";
import { FooterTabs } from "./tabs/FooterTabs";
import { ConsoleTab } from "./tabs/ConsoleTab";
import { ProblemsTab } from "./tabs/ProblemsTab";
import { OutputTab } from "./tabs/OutputTab";
import { FOOTER_TAB_IDS, type FooterTabType } from "./types";
import { KeyboardContext } from "../../context/KeyboardState";

const COLLAPSED_HEIGHT = 32; // 헤더 바 높이(h-8)
const OPEN_HEIGHT = 220; // 열렸을 때 최소 높이

export const Bottom = () => {
    const uiText = useUiText();
    const { layoutState, setLayoutState } = useContext(LayoutContext);
    const { backgroundStyle, backgroundClass } = useThemeStyle();
    const { submitCliCommand } = useContext(KeyboardContext);

    const footerRef = useRef<HTMLDivElement>(null);
    const handleMouseDown = useDragging({ targetRef: footerRef, type: "footer" });

    const isOpen = layoutState.resizeFooterHeight > COLLAPSED_HEIGHT;
    const isMobileSize = useCheckedMobileSize();

    const closeFooter = useCallback(() => {
        setLayoutState((prev) => ({
            ...prev,
            resizeFooterHeight: COLLAPSED_HEIGHT,
        }));
    }, [setLayoutState]);

    const openFooter = useCallback(() => {
        setLayoutState((prev) => ({
            ...prev,
            resizeFooterHeight: Math.max(prev.resizeFooterHeight, OPEN_HEIGHT),
        }));
    }, [setLayoutState]);

    // 탭 상태 관리
    const [activeTab, setActiveTab] = useState<FooterTabType>(
        () => {
            try {
                const stored = localStorage.getItem("footerActiveTab");
                return FOOTER_TAB_IDS.includes(stored as FooterTabType) ? (stored as FooterTabType) : "terminal";
            } catch {
                return "terminal";
            }
        }
    );

    // 외부(단축키 등)에서 CLI 출력이 생기면 패널을 열고 콘솔 탭으로 전환.
    // TERMINAL 탭은 같은 출력 값에 자기 결과를 쓰므로, 터미널에서 명령을 칠 때마다 콘솔로 튕기지 않도록 그때는 전환하지 않음
    // 최신 activeTab 을 읽되 탭 변경 자체로는 effect 가 다시 실행되지 않도록 effect event 로 분리
    const handleCliOutput = useEffectEvent(() => {
        if (activeTab !== "terminal") setActiveTab("console");
        openFooter();
    });
    useEffect(() => {
        // 외부 시스템(KeyboardContext 출력)과 패널 상태를 맞추는 동기화라 effect 가 적절함
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (submitCliCommand.value && submitCliCommand.value.trim() !== "") handleCliOutput();
    }, [submitCliCommand.value]);

    // activeTab 변경 시 localStorage에 저장
    const handleTabChange = (tab: FooterTabType) => {
        setActiveTab(tab);
        try {
            localStorage.setItem("footerActiveTab", tab);
        } catch {
            // 저장소 차단 환경에서는 무시
        }
    };

    return (
        <footer
            ref={footerRef}
            className={`absolute z-10 bottom-6 right-0 border-t border-sub-gary/30 ${backgroundClass} overflow-hidden flex flex-col`}
            style={{
                width: `calc(100% - ${isMobileSize ? LAYOUT_CONSTANTS.MOBILE_SIDEBAR_WIDTH : layoutState.resizeSidebarWidth}px)`,
                height: layoutState.resizeFooterHeight || COLLAPSED_HEIGHT,
                ...backgroundStyle,
            }}
        >
            {/* 탭 헤더 */}
            <header
                className="select-none text-sub-gary text-xs w-full h-8 flex items-center justify-between px-0 shrink-0"
                onDoubleClick={() => (isOpen ? closeFooter() : openFooter())}
                title={uiText("더블클릭 시 터미널 열기/닫기")}
            >
                <FooterTabs activeTab={activeTab} onTabChange={handleTabChange} />
                <button
                    type="button"
                    onClick={() => (isOpen ? closeFooter() : openFooter())}
                    className="px-3 h-full text-muted text-[1.25rem] hover:bg-foreground/5"
                    aria-label={uiText("터미널 열기/닫기")}
                >
                    {isOpen ? "▾" : "▴"}
                </button>
            </header>

            {/* 콘텐츠 영역 */}
            {isOpen && (
                <div className="flex-1 overflow-hidden">
                    {activeTab === "problems" && (
                        <div
                            id="footer-tabpanel-problems"
                            role="tabpanel"
                            aria-labelledby="footer-tab-problems"
                            tabIndex={0}
                            className="h-full"
                        >
                            <ProblemsTab />
                        </div>
                    )}
                    {activeTab === "output" && (
                        <div
                            id="footer-tabpanel-output"
                            role="tabpanel"
                            aria-labelledby="footer-tab-output"
                            tabIndex={0}
                            className="h-full"
                        >
                            <OutputTab />
                        </div>
                    )}
                    {activeTab === "terminal" && (
                        <div
                            id="footer-tabpanel-terminal"
                            role="tabpanel"
                            aria-labelledby="footer-tab-terminal"
                            tabIndex={0}
                            className="h-full"
                        >
                            <Cli />
                        </div>
                    )}
                    {activeTab === "console" && (
                        <div
                            id="footer-tabpanel-console"
                            role="tabpanel"
                            aria-labelledby="footer-tab-console"
                            tabIndex={0}
                            className="h-full"
                        >
                            <ConsoleTab />
                        </div>
                    )}
                </div>
            )}

            {/* 리사이즈 핸들도 열렸을 때만 */}
            {isOpen && (
                // 포인터 드래그 전용 장식 핸들이므로 보조기술에서 숨김
                <div
                    aria-hidden="true"
                    style={{
                        height: 10,
                        cursor: "ns-resize",
                        background: "transparent",
                        position: "absolute",
                        top: 0,
                        left: 0,
                        right: 0,
                        zIndex: 10,
                        touchAction: "none",
                        WebkitTapHighlightColor: "transparent",
                    }}
                    onMouseDown={handleMouseDown}
                    onTouchStart={handleMouseDown}
                    onPointerDown={handleMouseDown}
                />
            )}
        </footer>
    );
};
