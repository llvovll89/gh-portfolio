import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { test } from "node:test";
import assert from "node:assert/strict";
import ts from "typescript";

const require = createRequire(import.meta.url);
const cache = new Map();
function loadTypeScript(file) {
    const absolute = resolve(file);
    if (cache.has(absolute)) return cache.get(absolute);
    const source = ts.transpileModule(readFileSync(absolute, "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    const exports = {};
    const localRequire = name => name.startsWith(".")
        ? loadTypeScript(resolve(absolute, "..", `${name}.ts`))
        : require(name);
    new Function("require", "exports", source)(localRequire, exports);
    cache.set(absolute, exports);
    return exports;
}

const { ThemeMode } = loadTypeScript("src/context/constants/Theme.type.ts");
const { getThemePalette, getBootColors, contrast } = loadTypeScript("src/utils/themePalette.ts");
const { buildContactMailto } = loadTypeScript("src/utils/contactMailto.ts");

function assertReadable(palette, label) {
    const values = palette.variables;
    for (const surface of ["--surface", "--surface-panel", "--surface-inset"]) {
        for (const text of ["--text-primary", "--text-muted", "--accent", "--error", "--success"]) {
            assert.ok(contrast(values[surface], values[text]) >= 4.5, `${label}: ${text} on ${surface}`);
        }
        assert.ok(contrast(values[surface], values["--input-line"]) >= 3, `${label}: input boundary`);
    }
    assert.ok(contrast(values["--accent"], values["--on-accent"]) >= 4.5, `${label}: button label`);
}

test("all presets have readable text, focus colors, and button labels", () => {
    for (const mode of Object.values(ThemeMode)) assertReadable(getThemePalette(mode), mode);
});

test("custom hues remain readable across dark, bright, and borderline RGB backgrounds", () => {
    assert.equal(getThemePalette(ThemeMode.CUSTOM, "#ffffff").variables["--surface"], "#ffffff");
    assert.equal(getThemePalette(ThemeMode.CUSTOM, "#ffffff").dark, false);
    assert.equal(getThemePalette(ThemeMode.CUSTOM, "#000000").variables["--surface"], "#000000");
    for (let red = 0; red <= 255; red += 17) {
        for (let green = 0; green <= 255; green += 17) {
            for (let blue = 0; blue <= 255; blue += 17) {
                const hex = `#${[red, green, blue].map(value => value.toString(16).padStart(2, "0")).join("")}`;
                assertReadable(getThemePalette(ThemeMode.CUSTOM, hex), hex);
            }
        }
    }
});

test("system mode follows the OS and malformed custom colors fall back safely", () => {
    assert.equal(getThemePalette(ThemeMode.SYSTEM, undefined, true).dark, true);
    assert.equal(getThemePalette(ThemeMode.SYSTEM, undefined, false).dark, false);
    for (const color of [undefined, "", "#xyzxyz", "#fff", "red"]) assertReadable(getThemePalette(ThemeMode.CUSTOM, color), String(color));
});

test("mail app fallback preserves Unicode, newlines, and reserved URL characters", () => {
    const subject = "김건호님 문의 & collaboration\r\nReply";
    const body = "안녕하세요?\nReact + TypeScript #1 & 100%\nreply@example.com";
    const mailto = new URL(buildContactMailto("svvvs5579@naver.com", subject, body));
    assert.equal(mailto.protocol, "mailto:");
    assert.equal(mailto.pathname, "svvvs5579@naver.com");
    assert.equal(mailto.searchParams.get("subject"), "김건호님 문의 & collaboration Reply");
    assert.equal(mailto.searchParams.get("body"), body);
    assert.deepEqual([...mailto.searchParams.keys()], ["subject", "body"]);
});

test("boot loading colors in CSS match the system palettes", () => {
    const css = readFileSync("src/styles/workbench.css", "utf8");
    const dark = css.match(/:root \{[^}]*\}/)[0];
    const light = css.match(/prefers-color-scheme: light\) \{\s*(:root \{[^}]*\})/)[1];
    for (const [block, systemDark] of [[dark, true], [light, false]]) {
        for (const [name, value] of Object.entries(getBootColors(getThemePalette(ThemeMode.SYSTEM, undefined, systemDark)))) {
            assert.ok(block.includes(`${name}: ${value};`), `${systemDark ? "dark" : "light"} ${name}: ${value}`);
        }
    }
});

test("boot loading text matches every locale", () => {
    const html = readFileSync("index.html", "utf8");
    for (const language of ["ko", "en", "ja"]) {
        const { feedback } = JSON.parse(readFileSync(`src/i18n/locales/${language}.json`, "utf8"));
        for (const key of ["loading", "loadingLate", "refresh"]) {
            assert.ok(html.includes(`<span class="boot-text" lang="${language}">${feedback[key]}</span>`), `${language} ${key}`);
        }
    }
});

function runBoot(root, stored = {}, pathname = "/blog") {
    const listeners = {};
    const timers = [];
    const calls = { reload: 0 };
    new Function("document", "localStorage", "addEventListener", "setTimeout", "location", readFileSync("public/boot.js", "utf8"))(
        { documentElement: root },
        { getItem: key => stored[key] ?? null },
        (type, listener) => { listeners[type] = listener; },
        (callback, delay) => timers.push({ callback, delay }),
        { pathname, reload: () => { calls.reload += 1; } },
    );
    return { listeners, timers, calls };
}

test("boot script offers a refresh when the app file fails or is late", () => {
    const root = { dataset: {}, style: {} };
    const { listeners, timers, calls } = runBoot(root);
    // 앱 파일이 아닌 스크립트·이미지, 실행 중 오류(target 이 window)는 무시
    for (const target of [{ tagName: "SCRIPT", type: "" }, { tagName: "IMG" }, {}]) listeners.error({ target });
    assert.equal(root.dataset.boot, undefined);
    timers[0].callback();
    assert.equal(root.dataset.boot, "late");
    listeners.error({ target: { tagName: "SCRIPT", type: "module" } });
    assert.equal(root.dataset.boot, "failed");
    timers[0].callback();
    assert.equal(root.dataset.boot, "failed");
    listeners.click({ target: { closest: () => null } });
    assert.equal(calls.reload, 0);
    listeners.click({ target: { closest: selector => selector === "#boot-reload" ? {} : null } });
    assert.equal(calls.reload, 1);
    assert.ok(readFileSync("src/components/loading/RouteLoading.tsx", "utf8").includes(`LATE_AFTER_MS = ${timers[0].delay};`));
});

test("boot script applies the saved theme and language and survives bad storage", () => {
    const run = (stored) => {
        const styles = {};
        const root = { lang: "ko", dataset: {}, style: { setProperty: (name, value) => { styles[name] = value; } } };
        runBoot(root, stored);
        // 사이드바 너비 변수는 아래 테스트에서 따로 확인
        delete styles["--boot-sidebar"];
        delete styles["--boot-activity"];
        return { lang: root.lang, styles };
    };
    const bootColors = getBootColors(getThemePalette(ThemeMode.SUB_PINK));
    assert.deepEqual(run({ "portfolio-theme-settings": JSON.stringify({ mode: ThemeMode.SUB_PINK, bootColors }), "portfolio-settings": JSON.stringify({ language: "ja" }) }), { lang: "ja", styles: bootColors });
    assert.deepEqual(run({ "portfolio-theme-settings": JSON.stringify({ mode: ThemeMode.SYSTEM, bootColors }) }), { lang: "ko", styles: {} });
    assert.deepEqual(run({ "portfolio-theme-settings": JSON.stringify({ mode: ThemeMode.DARK }) }), { lang: "ko", styles: {} });
    assert.deepEqual(run({ "portfolio-theme-settings": "{broken", "portfolio-settings": "null" }), { lang: "ko", styles: {} });
});

test("boot script sizes the loading skeleton like the sidebar the app will draw", () => {
    const sidebar = (stored) => {
        const styles = {};
        runBoot({ lang: "ko", dataset: {}, style: { setProperty: (name, value) => { styles[name] = value; } } }, stored);
        return [styles["--boot-sidebar"], styles["--boot-activity"]];
    };
    assert.deepEqual(sidebar({}), ["300px", "40px"]);
    assert.deepEqual(sidebar({ "portfolio-layout-state": JSON.stringify({ resizeSidebarWidth: 420 }) }), ["420px", "40px"]);
    assert.deepEqual(sidebar({ "portfolio-layout-state": JSON.stringify({ resizeSidebarWidth: 40, expandedSidebarWidth: 360 }) }), ["360px", "40px"]);
    assert.deepEqual(sidebar({ "portfolio-selected-nav": "null", "portfolio-layout-state": JSON.stringify({ resizeSidebarWidth: 420 }) }), ["40px", "40px"]);
    assert.deepEqual(sidebar({ "portfolio-layout-state": JSON.stringify({ resizeSidebarWidth: 420, sidebarHidden: true }) }), ["0px", "0px"]);
    assert.deepEqual(sidebar({ "portfolio-layout-state": "{broken" }), [undefined, undefined]);
});

test("boot script shows the prerendered home only on the home address", () => {
    const home = (pathname) => {
        const root = { lang: "ko", dataset: {}, style: { setProperty() {} } };
        runBoot(root, {}, pathname);
        return "home" in root.dataset;
    };
    assert.equal(home("/"), true);
    for (const pathname of ["/blog", "/projects/hovie", "/index"]) assert.equal(home(pathname), false);
});
