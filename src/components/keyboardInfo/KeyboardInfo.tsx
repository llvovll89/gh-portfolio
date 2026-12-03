import { useModalBackground } from "../../hooks/useModalBackground";
import { useUiText } from "../../hooks/useUiText";
import { useContext } from "react";
import { KeyboardContext } from "../../context/KeyboardState";
import { keyboardKeyAndStateMock } from "./constants/mock";
import { formatKeyCombo } from "../../constants/keyboardConstants";
import { getShortcut } from "../../utils/shortcutConfig";
import { Portal } from "../Portal";
import { useFocusTrap } from "../../hooks/useFocusTrap";

export const KeyboardInfo = () => {
    const uiText = useUiText();
    const { setIsVisibleKeyboardInfo, isVisibleKeyboardInfo } =
        useContext(KeyboardContext);
    const containerRef = useFocusTrap(isVisibleKeyboardInfo);
    useModalBackground(isVisibleKeyboardInfo);

    return (
        <Portal>
            {/* 백드롭 클릭 닫기는 마우스 보조 동작이며, 키보드는 Escape 1회 및 닫기 버튼으로 닫힘 */}
            {/* eslint-disable-next-line jsx-a11y-x/no-noninteractive-element-interactions */}
            <section
                className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0c1018]/50 backdrop-blur-md"
                role="dialog"
                aria-modal="true"
                aria-label={uiText("키보드 단축키 안내")}
                onClick={(e) => { if (e.target === e.currentTarget) setIsVisibleKeyboardInfo(false); }}
                onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setIsVisibleKeyboardInfo(false); } }}
            >
                <div
                    ref={containerRef}
                    className={[
                        "relative w-full max-w-sm sm:max-w-md md:max-w-xl overflow-hidden rounded-[5px]",
                        "border border-line bg-panel text-foreground",
                        "shadow-[0_30px_90px_rgba(2,6,23,0.35)]",
                    ].join(" ")}
                >
                    {/* subtle highlight */}
                    <div className="pointer-events-none absolute inset-0">
                        <div className="absolute -top-24 left-1/2 h-48 w-130 -translate-x-1/2 rounded-full bg-linear-to-r from-primary/18 via-fuchsia-400/14 to-sky-400/18 blur-3xl" />
                        <div className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-primary/35 to-transparent" />
                    </div>

                    <header className="relative flex items-center justify-between px-3 sm:px-5 py-3 sm:py-4 border-b border-line gap-2">
                        <div className="flex items-center gap-2">
                            <span className="inline-flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-xl bg-panel ring-1 ring-line text-sm sm:text-base">
                                ⌘
                            </span>
                            <div className="leading-tight">
                                <p className="text-xs sm:text-sm font-semibold tracking-tight">
                                    {uiText("키보드 단축키")}</p>
                                <p className="text-2xs sm:text-xs text-muted">
                                    {uiText("자주 쓰는 키 조합 모음")}</p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => setIsVisibleKeyboardInfo(false)}
                            className={[
                                "inline-flex items-center justify-center rounded-lg px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-medium",
                                "border border-line bg-panel text-muted",
                                "transition-colors",
                                "hover:bg-panel",
                                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2",
                            ].join(" ")}
                            aria-label={uiText("닫기")}
                        >
                            {uiText("닫기")}</button>
                    </header>

                    <ul className="relative max-h-[60vh] sm:max-h-[70vh] overflow-y-auto px-3 sm:px-5 py-3 sm:py-4">
                        {keyboardKeyAndStateMock.map((item) => (
                            <li
                                key={uiText(item.key)}
                                className={[
                                    "group flex items-center justify-between gap-4",
                                    "py-2",
                                    "border-b border-line last:border-b-0",
                                ].join(" ")}
                            >
                                <span className="text-[clamp(0.7rem,1.2vw,0.9rem)] text-muted">
                                    {uiText(item.label)}
                                </span>

                                {/* keycap */}
                                <span
                                    className={[
                                        "shrink-0 inline-flex items-center justify-center",
                                        "rounded-lg px-2 py-1",
                                        "text-[12px] font-semibold tracking-wide",
                                        "bg-panel text-muted",
                                        "border border-line",
                                        "text-[clamp(0.7rem,1.2vw,0.9rem)]",
                                        "shadow-[inset_0_-1px_0_rgba(2,6,23,0.06)]",
                                        "group-hover:border-primary/30 group-hover:bg-primary/5",
                                        "transition-colors",
                                    ].join(" ")}
                                >
                                    {item.id ? formatKeyCombo(getShortcut(item.id)) : item.key}
                                </span>
                            </li>
                        ))}
                    </ul>

                    <div className="relative px-3 sm:px-5 py-3 sm:py-4 border-t border-line flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                        <p className="text-2xs sm:text-xs text-muted">
                            {uiText("팁:")}<span className="font-medium">ESC</span>{uiText("를 두 번 누르면 열려있는 UI를 한 번에 닫을 수 있어요.")}</p>

                        <button
                            type="button"
                            onClick={() => setIsVisibleKeyboardInfo(false)}
                            className={[
                                "text-xs font-medium text-muted",
                                "hover:text-foreground transition-colors",
                            ].join(" ")}
                        >
                            {uiText("확인")}</button>
                    </div>
                </div>
            </section>
        </Portal>
    );
};
