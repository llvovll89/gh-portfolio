import { useTranslation } from "react-i18next";
/** 앱 JS 를 받기 전에는 index.html 의 #boot-loading 이 같은 모양으로 먼저 보이므로 함께 수정 */
export const RouteLoading = () => {
    const { t } = useTranslation();
    return <div role="status" aria-live="polite" className="fixed inset-0 z-50 grid place-items-center bg-base-navy text-foreground">
        <div className="flex items-center gap-3 text-sm"><span aria-hidden="true" className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />{t("feedback.loading")}</div>
    </div>;
};
