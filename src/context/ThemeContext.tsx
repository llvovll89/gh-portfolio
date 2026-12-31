import { useState, useEffect, useLayoutEffect, useMemo } from "react";
import { ThemeContext, type SelectedThemeState } from "./ThemeState";
import { ThemeMode } from "./constants/Theme.type";
import { getBootColors, getThemePalette } from "../utils/themePalette";
const THEME_STORAGE_KEY = "portfolio-theme-settings";

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
    const [selectedTheme, setSelectedTheme] = useState<SelectedThemeState>(() => {
        try {
            const stored = localStorage.getItem(THEME_STORAGE_KEY);
            if (stored) {
                const parsed = JSON.parse(stored) as { mode?: ThemeMode; customColor?: string };
                return {
                    mode: parsed.mode && Object.values(ThemeMode).includes(parsed.mode) ? parsed.mode : ThemeMode.SYSTEM,
                    isVisibleThemeDropdown: false,
                    customColor: parsed.customColor,
                };
            }
        } catch (error) {
            console.error("Failed to load theme settings:", error);
        }
        return { mode: ThemeMode.SYSTEM, isVisibleThemeDropdown: false };
    });

    const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
    useEffect(() => {
        const media = window.matchMedia('(prefers-color-scheme: dark)');
        const handleChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
        media.addEventListener('change', handleChange);
        return () => media.removeEventListener('change', handleChange);
    }, []);

    const palette = useMemo(() => getThemePalette(selectedTheme.mode, selectedTheme.customColor, systemDark), [selectedTheme.mode, selectedTheme.customColor, systemDark]);
    useLayoutEffect(() => {
        const root = document.documentElement;
        root.dataset.theme = palette.dark ? 'dark' : 'light';
        root.style.colorScheme = palette.dark ? 'dark' : 'light';
        for (const [name, value] of Object.entries(palette.variables)) root.style.setProperty(name, value);
    }, [palette]);

    useEffect(() => {
        try {
            localStorage.setItem(
                THEME_STORAGE_KEY,
                JSON.stringify({
                    mode: selectedTheme.mode,
                    customColor: selectedTheme.customColor,
                    // public/boot.js 가 앱 실행 전 로딩 표시에 쓰는 색 (시스템 테마는 CSS 가 담당해 쓰지 않음).
                    // OS 다크 전환에 따라 바뀌는 palette 에 의존하면 다른 탭에서 고른 테마를 덮어쓰므로 여기서 따로 계산
                    bootColors: getBootColors(getThemePalette(selectedTheme.mode, selectedTheme.customColor)),
                }),
            );
        } catch (error) {
            console.error("Failed to save theme settings:", error);
        }
    }, [selectedTheme.mode, selectedTheme.customColor]);

    const value = useMemo(
        () => ({ selectedTheme, setSelectedTheme, resolvedDark: palette.dark }),
        [selectedTheme, palette.dark],
    );

    return (
        <ThemeContext.Provider value={value}>
            {children}
        </ThemeContext.Provider>
    );
};
