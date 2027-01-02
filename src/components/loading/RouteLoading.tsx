import { useContext, useEffect, useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { LayoutContext } from "../../context/LayoutContext";

/** 이 시간이 지나도 페이지 파일을 받지 못하면 새로고침을 안내 (public/boot.js 와 같은 값) */
const LATE_AFTER_MS = 15000;

/** 앱 JS 를 받기 전에는 index.html 의 #boot-loading 이 같은 모양으로 먼저 보이므로 함께 수정 */
export const RouteLoading = () => {
    const { t } = useTranslation();
    const { layoutState } = useContext(LayoutContext);
    const [late, setLate] = useState(false);
    useEffect(() => {
        const timer = setTimeout(() => setLate(true), LATE_AFTER_MS);
        return () => clearTimeout(timer);
    }, []);
    // 페이지가 바뀌는 동안에도 지금 사이드바 너비 그대로 워크벤치 틀을 그려 화면이 흔들리지 않게 함
    const sidebar = layoutState.sidebarHidden ? 0 : layoutState.resizeSidebarWidth;
    const chromeStyle = { "--boot-sidebar": `${sidebar}px`, "--boot-activity": sidebar ? "40px" : "0px" } as CSSProperties;
    return <div role="status" aria-live="polite" style={chromeStyle} className="boot-layout fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-base-navy px-6 text-foreground">
        <div className="boot-chrome" aria-hidden="true"><span className="boot-side" /><span className="boot-activity" /><span className="boot-tabs" /><span className="boot-status" /><span className="boot-bottom" /></div>
        <div className={`flex items-center gap-3 text-sm ${late ? "flex-col text-center" : ""}`}><span aria-hidden="true" className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-primary border-t-transparent" />{late ? <span className="max-w-sm text-balance break-keep leading-6">{t("feedback.loadingLate")}</span> : t("feedback.loading")}</div>
        {late && <button type="button" className="workbench-button" style={{ borderColor: "currentColor" }} onClick={() => window.location.reload()}>{t("feedback.refresh")}</button>}
    </div>;
};
