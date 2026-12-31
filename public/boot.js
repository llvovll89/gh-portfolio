// 앱 JS 를 받기 전 로딩 표시(index.html 의 #boot-loading)가 사용자가 고른 테마 색·언어로 보이게 함.
// CSP 가 인라인 스크립트를 막으므로 별도 파일로 둠. 저장 형식은 ThemeContext.tsx·generalSettings.ts 와 같음
(function () {
    var root = document.documentElement;
    try {
        var theme = JSON.parse(localStorage.getItem("portfolio-theme-settings") || "{}") || {};
        // 시스템 테마는 저장 시점과 OS 설정이 다를 수 있어 CSS 의 prefers-color-scheme 에 맡김
        if (theme.mode !== "system") {
            for (var name in theme.bootColors) root.style.setProperty(name, theme.bootColors[name]);
        }
    } catch { /* 저장값을 못 읽으면 기본 색 */ }
    try {
        var language = (JSON.parse(localStorage.getItem("portfolio-settings") || "{}") || {}).language;
        if (language === "en" || language === "ja") root.lang = language;
    } catch { /* 저장값을 못 읽으면 한국어 */ }
})();
