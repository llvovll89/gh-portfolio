import { SETTINGS_STORAGE_KEY } from "../constants/settings";
import { updateGeneralSettings } from "../utils/generalSettings";
import i18n, { type BackendModule, type ResourceLanguage } from "i18next";
import { initReactI18next } from "react-i18next";
import ko from "./locales/ko.json";

const SUPPORTED_LANGUAGES = ["ko", "en", "ja"];

let defaultLanguage = "ko";
try {
    const stored = JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) ?? "{}") as { language?: string } | null;
    const language = stored?.language;
    if (language && SUPPORTED_LANGUAGES.includes(language)) defaultLanguage = language;
} catch { /* use Korean when saved settings are unavailable */ }

// ko(기본·fallback)만 번들에 포함하고 en/ja는 필요할 때 별도 청크로 로드
const lazyLocales: Record<string, () => Promise<{ default: ResourceLanguage }>> = {
    en: () => import("./locales/en.json"),
    ja: () => import("./locales/ja.json"),
};
const localeBackend: BackendModule = {
    type: "backend",
    init() {},
    read(language, _namespace, callback) {
        const load = lazyLocales[language];
        if (!load) return callback(null, language === "ko" ? ko : {});
        // 두 번째 인자가 truthy여야 i18next가 재시도하고, 최종 실패 후에도 다음 changeLanguage에서 다시 요청함 (null이면 영구 실패 처리)
        load().then(module => callback(null, module.default), (error: Error) => callback(error, true));
    },
};

const updateDocumentLanguage = (language: string) => { document.documentElement.lang = language.slice(0, 2); };
i18n.on("languageChanged", updateDocumentLanguage);

/** 저장된 언어 리소스까지 로드되면 resolve — main.tsx는 이후에 렌더해 잘못된 언어 노출을 막음 */
export const i18nReady = i18n.use(localeBackend).use(initReactI18next).init({
    resources: { ko: { translation: ko } },
    partialBundledLanguages: true,
    supportedLngs: SUPPORTED_LANGUAGES,
    lng: defaultLanguage,
    fallbackLng: "ko",
    // 청크 로드 재시도는 짧게 (350ms → 700ms) — 오프라인에서 언어 버튼 응답이 수 초간 멈추지 않도록
    maxRetries: 2,
    interpolation: {
        escapeValue: false,
    },
});

/**
 * 리소스 로드까지 확인한 뒤 언어를 전환하고 저장. 로드 실패 시 이전 언어로 되돌리고 false 반환
 * (i18next는 로드 실패에도 언어를 바꿔버려 "EN 표시 + 한국어 본문 + 설정 저장" 상태가 되던 문제 방지)
 */
export async function changeAppLanguage(next: string): Promise<boolean> {
    const previous = i18n.language;
    await i18n.changeLanguage(next);
    if (next === "ko" || i18n.hasResourceBundle(next, "translation")) {
        updateGeneralSettings({ language: next });
        return true;
    }
    await i18n.changeLanguage(previous);
    return false;
}

export default i18n;
