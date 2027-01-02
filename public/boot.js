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
    // 로딩 화면의 워크벤치 틀을 앱이 그릴 사이드바 너비에 맞춤 (Aside.tsx 의 너비 규칙: 숨김 0, 패널 닫힘 40, 열림 = 사용자가 조절한 너비)
    try {
        var layout = JSON.parse(localStorage.getItem("portfolio-layout-state") || "{}") || {};
        var closed = localStorage.getItem("portfolio-selected-nav") === "null";
        var expanded = layout.resizeSidebarWidth > 40 ? layout.resizeSidebarWidth : layout.expandedSidebarWidth || 300;
        var width = layout.sidebarHidden ? 0 : closed ? 40 : expanded;
        root.style.setProperty("--boot-sidebar", width + "px");
        root.style.setProperty("--boot-activity", width ? "40px" : "0px");
    } catch { /* 저장값을 못 읽으면 기본 너비(300px) */ }
    try {
        var language = (JSON.parse(localStorage.getItem("portfolio-settings") || "{}") || {}).language;
        if (language === "en" || language === "ja") root.lang = language;
    } catch { /* 저장값을 못 읽으면 한국어 */ }

    // 서비스 워커는 다른 주소에도 홈 HTML 을 내려 주므로, 실제 홈 주소에서만 미리 그린 홈 첫 화면을 보여 줌 (index.html 의 .boot-home)
    if (location.pathname === "/") root.dataset.home = "";

    // 앱 JS 를 받지 못하면(failed) 바로, 응답이 늦으면(late) 15초 뒤에 새로고침 안내로 바꿈. 앱이 뜨면 로딩 표시와 함께 사라짐.
    // 앱 파일은 body 보다 먼저 실패할 수 있으므로 상태를 html 에 표시. 15초는 RouteLoading.tsx 와 같게 유지
    addEventListener("error", function (event) {
        if (event.target.tagName === "SCRIPT" && event.target.type === "module") root.dataset.boot = "failed";
    }, true);
    setTimeout(function () { root.dataset.boot = root.dataset.boot || "late"; }, 15000);
    addEventListener("click", function (event) {
        if (event.target.closest("#boot-reload")) location.reload();
    });
})();
