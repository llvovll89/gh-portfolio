import { Suspense, useContext, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { KeyboardContext } from "../../context/KeyboardState";
import { useToast } from "../../context/ToastState";
import { useKeyboardEvent } from "../../hooks/useKeyboardEvent";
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
