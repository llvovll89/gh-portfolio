import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useToast } from "../context/ToastState";
import { changeAppLanguage } from "../i18n/i18n";

/** 헤더 버튼·설정·커맨드 팔레트 공용 언어 전환 — 리소스 로드 실패 시 이전 언어 유지 + 안내 토스트 */
export function useChangeLanguage() {
    const { t } = useTranslation();
    const { showToast } = useToast();
    return useCallback((next: string) => {
        void changeAppLanguage(next).then((ok) => {
            if (!ok) showToast(t("feedback.languageLoadError"), "error");
        });
    }, [showToast, t]);
}
