import { Suspense, useContext, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import { DEFAULT } from "../../routes/route";
import { KeyboardContext } from "../../context/KeyboardState";
import { useToast } from "../../context/ToastState";
import { useKeyboardEvent } from "../../hooks/useKeyboardEvent";
import { useCheckedMobile } from "../../hooks/useCheckedMobile";
import { useUiText } from "../../hooks/useUiText";

const PALETTE_HINT_STORAGE_KEY = "portfolio-palette-hint-shown";
import { retryableLazy, useRetryableLazy } from "../../hooks/useRetryableLazy";
import { LazyErrorBoundary } from "../error/LazyErrorBoundary";

const logViewerLoader = retryableLazy(() =>
    import("../LogViewer/LogViewer").then((m) => ({ default: m.LogViewer })),
);
const commandPaletteLoader = retryableLazy(() =>
    import("../commandPalette/CommandPalette").then((m) => ({ default: m.CommandPalette })),
);

export const AppChildContainer = () => {
    const { t } = useTranslation();
    const { showToast } = useToast();
    const { submitCliCommand, setSubmitCliCommand, isVisibleCommandPalette, setIsVisibleCommandPalette } = useContext(KeyboardContext);
    const logViewer = useRetryableLazy(logViewerLoader);
    const commandPalette = useRetryableLazy(commandPaletteLoader);
    useKeyboardEvent();
    const isTouchDevice = useCheckedMobile();
    const isHome = useLocation().pathname === DEFAULT;
    const uiText = useUiText();

    // VS Code 형태의 장치가 많아 첫 방문자가 길을 찾기 어려움 — 키보드 환경에서 한 번만 팔레트를 안내
    useEffect(() => {
        // 홈은 첫 화면의 프로젝트 창을 가리지 않도록 다음 페이지에서 안내
        if (isTouchDevice || isHome) return;
        try {
            if (localStorage.getItem(PALETTE_HINT_STORAGE_KEY)) return;
        } catch {
            return;
        }
        // 기록은 실제로 띄울 때 — StrictMode 재실행·언어 전환으로 타이머가 취소돼도 안내가 사라지지 않게 함
        const timer = setTimeout(() => {
            try { localStorage.setItem(PALETTE_HINT_STORAGE_KEY, "1"); } catch { /* 저장 불가 환경은 매번 안내 */ }
            showToast(uiText("Tip: Ctrl+Shift+P 로 명령 팔레트를 열어 페이지를 빠르게 이동할 수 있어요."), "info");
        }, 2500);
        return () => clearTimeout(timer);
    }, [isTouchDevice, isHome, showToast, uiText]);

    useEffect(() => {
        return () => {
            setSubmitCliCommand((prev) => ({
                ...prev,
                isVisibleCommandUi: false,
            }));
        };
    }, [setSubmitCliCommand]);

    // 청크 로드 실패 시 오버레이를 닫고 새 lazy로 교체 — 다음에 열 때 다시 로드를 시도
    const handleLogViewerError = () => {
        logViewer.markFailed();
        logViewer.retry();
        setSubmitCliCommand((prev) => ({ ...prev, isVisibleCommandUi: false }));
        showToast(t("feedback.overlayLoadError"), "error");
    };
    const handleCommandPaletteError = () => {
        commandPalette.markFailed();
        commandPalette.retry();
        setIsVisibleCommandPalette(false);
        showToast(t("feedback.overlayLoadError"), "error");
    };

    return (
        <>
            <LazyErrorBoundary key={`log-${logViewer.attempt}`} onError={handleLogViewerError}>
                <Suspense fallback={null}>
                    {submitCliCommand.isVisibleCommandUi && <logViewer.Component />}
                </Suspense>
            </LazyErrorBoundary>
            <LazyErrorBoundary key={`palette-${commandPalette.attempt}`} onError={handleCommandPaletteError}>
                <Suspense fallback={null}>
                    {isVisibleCommandPalette && <commandPalette.Component />}
                </Suspense>
            </LazyErrorBoundary>
        </>
    );
};
