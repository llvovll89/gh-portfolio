import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { uiTextKey } from "../utils/uiText";

/**
 * 한국어 원문 기반 UI 문구 번역 함수.
 * 언어 전환 시 새 `t`로 교체되므로 React Compiler 메모이제이션이 함께 무효화됨
 * (전역 i18n.t를 직접 호출하면 상수로 캐시되어 이전 언어가 남음)
 */
export function useUiText() {
    const { t } = useTranslation();
    return useCallback((text: string) => t(uiTextKey(text), { defaultValue: text }), [t]);
}
