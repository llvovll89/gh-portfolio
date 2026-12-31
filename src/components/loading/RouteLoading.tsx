import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

/** 이 시간이 지나도 페이지 파일을 받지 못하면 새로고침을 안내 (public/boot.js 와 같은 값) */
const LATE_AFTER_MS = 15000;

/** 앱 JS 를 받기 전에는 index.html 의 #boot-loading 이 같은 모양으로 먼저 보이므로 함께 수정 */
export const RouteLoading = () => {
    const { t } = useTranslation();
    const [late, setLate] = useState(false);
    useEffect(() => {
        const timer = setTimeout(() => setLate(true), LATE_AFTER_MS);
        return () => clearTimeout(timer);
    }, []);
    return <div role="status" aria-live="polite" className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-base-navy px-6 text-foreground">
        <div className={`flex items-center gap-3 text-sm ${late ? "flex-col text-center" : ""}`}><span aria-hidden="true" className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-primary border-t-transparent" />{late ? <span className="max-w-sm text-balance break-keep leading-6">{t("feedback.loadingLate")}</span> : t("feedback.loading")}</div>
        {late && <button type="button" className="workbench-button" style={{ borderColor: "currentColor" }} onClick={() => window.location.reload()}>{t("feedback.refresh")}</button>}
    </div>;
};
