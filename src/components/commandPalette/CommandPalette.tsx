import { useChangeLanguage } from "@/hooks/useChangeLanguage";
import { getShortcut } from "@/utils/shortcutConfig";
import { Portal } from "../Portal";
import { useModalBackground } from "../../hooks/useModalBackground";
import { useUiText } from "../../hooks/useUiText";
import { useContext, useEffect, useRef, useState } from "react";
import { KeyboardContext } from "@/context/KeyboardState";
import { LayoutContext } from "@/context/LayoutContext";
import { TerminalContext } from "@/context/TerminalState";
import { NavigationContext } from "@/context/NavigationContext";
import { ThemeContext } from "@/context/ThemeState";
import { NavType } from "@/components/aside/constants/Nav.type";
import {
    formatKeyCombo,
    LAYOUT_HEIGHTS,
    SHORTCUT_DESCRIPTIONS_KO,
    SHORTCUT_DESCRIPTIONS_EN,
    SHORTCUT_DESCRIPTIONS_JA,
} from "@/constants/keyboardConstants";
import { KeyboardShortcutId } from "@/types/Keyboard.types";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { useHandlePushPath } from "@/hooks/useHandlePushPath";
import {
    BLOG,
    CONTACT,
    DEFAULT,
    PROJECTS,
    RESUME,
    USES,
    NOW,
    CHANGELOG,
} from "@/routes/route";
import { ThemeMode } from "@/context/constants/Theme.type";
import { useTranslation } from "react-i18next";
import {
    CATEGORY_ORDER,
    COMMAND_USAGE_STATS_STORAGE_KEY,
    COMMAND_USAGE_STORAGE_VERSION,
    LANGUAGE_LABELS,
    MAX_PINNED_COMMANDS,
    MAX_RECENT_COMMANDS,
    MAX_RECOMMENDED_COMMANDS,
    PINNED_COMMANDS_STORAGE_KEY,
    RECENT_COMMANDS_STORAGE_KEY,
    THEME_LABELS,
    THEME_MODE_ORDER,
    readStoredList,
    readUsageStats,
    type Command,
    type CommandRow,
    type CommandUsageStats,
    type CommandUsageStorage,
} from "./commandPaletteModel";
import { Highlight } from "./Highlight";
import { projectPath, useProjects } from "@/pages/projects/useProjects";
import { loadAllPosts } from "@/utils/loadAllPosts";

const MAX_POST_RESULTS = 8;
// 콘텐츠 항목은 검색 중에만 존재하므로 고정해도 빈 팔레트에 나타나지 않음 → 고정 대상에서 제외
const isContentCommand = (command: Command) => command.category === "Project" || command.category === "Post";

/**
 * 명령 팔레트 컴포넌트
 * @description Ctrl+Shift+P로 호출되는 VS Code 스타일 명령 팔레트
 */
export const CommandPalette = () => {
    const uiText = useUiText();
    const { i18n, t } = useTranslation();
    const changeLanguage = useChangeLanguage();
    const shortcutDescriptions = i18n.language.startsWith("en") ? SHORTCUT_DESCRIPTIONS_EN : i18n.language.startsWith("ja") ? SHORTCUT_DESCRIPTIONS_JA : SHORTCUT_DESCRIPTIONS_KO;
    const {
        isVisibleCommandPalette,
        setIsVisibleCommandPalette,
        toggleKeyboardInfo,
    } = useContext(KeyboardContext);
    const { setLayoutState } = useContext(LayoutContext);
    const { isTerminalVisible, setIsTerminalVisible } = useContext(TerminalContext);
    // Ctrl+` 단축키(handleToggleFooterUI)와 같게 표시 여부와 높이를 함께 토글 — 높이만 바꾸면 숨겨진 터미널이 렌더되지 않음
    const toggleTerminal = () => {
        const next = !isTerminalVisible;
        setIsTerminalVisible(next);
        setLayoutState((prev) => ({
            ...prev,
            resizeFooterHeight: next ? LAYOUT_HEIGHTS.FOOTER_OPEN : LAYOUT_HEIGHTS.FOOTER_COLLAPSED,
        }));
    };
    const { setSelectedNav, closedTabs, setClosedTabs, selectedPathState, setPinnedTabs } = useContext(NavigationContext);
    const { setSelectedTheme } = useContext(ThemeContext);
    const handlePushPath = useHandlePushPath();
    const projects = useProjects();

    const [searchQuery, setSearchQuery] = useState("");
    const [selectedIndex, setSelectedIndex] = useState(-1);
    const [recentCommandIds, setRecentCommandIds] = useState<string[]>(() => readStoredList(RECENT_COMMANDS_STORAGE_KEY));
    const [pinnedCommandIds, setPinnedCommandIds] = useState<string[]>(() => readStoredList(PINNED_COMMANDS_STORAGE_KEY));
    const [showPinnedOnly, setShowPinnedOnly] = useState(false);
    const [rankingTime] = useState(() => Date.now());
    const [usageStats, setUsageStats] = useState<CommandUsageStats>(readUsageStats);
    const inputRef = useRef<HTMLInputElement>(null);
    const containerRef = useFocusTrap(isVisibleCommandPalette);
    useModalBackground(isVisibleCommandPalette);

    const setLanguage = (next: "ko" | "en" | "ja") => {
        changeLanguage(next);
    };

    // 프로젝트·블로그 글은 검색어가 있을 때만 결과에 섞음 — 빈 팔레트가 콘텐츠 목록으로 넘치지 않도록
    const contentQuery = searchQuery.trim().toLowerCase();
    const contentCommands: Command[] = contentQuery ? [
        ...projects.map(project => ({
            id: `project-${project.slug}`,
            label: project.title,
            description: project.description,
            shortcut: "",
            category: "Project" as const,
            keywords: project.skills,
            action: () => handlePushPath(projectPath(project)),
        })),
        ...loadAllPosts()
            .filter(post => [post.title, post.summary ?? "", ...(post.tags ?? [])].some(text => text.toLowerCase().includes(contentQuery)))
            .slice(0, MAX_POST_RESULTS)
            .map(post => ({
                id: `post-${post.slug}`,
                label: post.title,
                description: post.summary ?? post.date,
                shortcut: "",
                category: "Post" as const,
                keywords: post.tags,
                action: () => handlePushPath(`/blog/${post.slug}`),
            })),
    ] : [];

    // 사용 가능한 명령 목록
    const commands: Command[] = [
        {
            id: KeyboardShortcutId.TOGGLE_KEYBOARD_INFO,
            label: uiText(shortcutDescriptions[KeyboardShortcutId.TOGGLE_KEYBOARD_INFO]),
            description: uiText("사용 가능한 키보드 단축키 전체 목록을 확인합니다"),
            shortcut: formatKeyCombo(
                getShortcut(KeyboardShortcutId.TOGGLE_KEYBOARD_INFO),
            ),
            category: "System",
            keywords: ["shortcut", "help", "info", "단축키"],
            action: toggleKeyboardInfo,
        },
        {
            id: KeyboardShortcutId.TOGGLE_FOOTER,
            label: shortcutDescriptions[KeyboardShortcutId.TOGGLE_FOOTER],
            description: uiText("하단 터미널 패널을 열거나 닫습니다"),
            shortcut: formatKeyCombo(
                getShortcut(KeyboardShortcutId.TOGGLE_FOOTER),
            ),
            category: "Layout",
            keywords: ["terminal", "footer", "panel", "터미널"],
            action: toggleTerminal,
        },
        {
            id: KeyboardShortcutId.TOGGLE_FOLDER,
            label: shortcutDescriptions[KeyboardShortcutId.TOGGLE_FOLDER],
            description: uiText("좌측 파일 탐색기 패널을 토글합니다"),
            shortcut: formatKeyCombo(
                getShortcut(KeyboardShortcutId.TOGGLE_FOLDER),
            ),
            category: "Navigation",
            keywords: ["folder", "explorer", "files", "폴더"],
            action: () => {
                setSelectedNav((prev) =>
                    prev === NavType.FOLDER ? null : NavType.FOLDER,
                );
            },
        },
        {
            id: KeyboardShortcutId.TOGGLE_SEARCH,
            label: shortcutDescriptions[KeyboardShortcutId.TOGGLE_SEARCH],
            description: uiText("파일 및 콘텐츠 검색 패널을 열거나 닫습니다"),
            shortcut: formatKeyCombo(
                getShortcut(KeyboardShortcutId.TOGGLE_SEARCH),
            ),
            category: "Navigation",
            keywords: ["search", "find", "검색"],
            action: () => {
                setSelectedNav((prev) =>
                    prev === NavType.SEARCH ? null : NavType.SEARCH,
                );
            },
        },
        {
            id: KeyboardShortcutId.TOGGLE_SIDEBAR,
            label: shortcutDescriptions[KeyboardShortcutId.TOGGLE_SIDEBAR],
            description: uiText("사이드바 전체를 숨기거나 표시합니다"),
            shortcut: formatKeyCombo(
                getShortcut(KeyboardShortcutId.TOGGLE_SIDEBAR),
            ),
            category: "Layout",
            keywords: ["sidebar", "layout", "사이드바"],
            action: () => {
                setLayoutState((prev) => ({ ...prev, sidebarHidden: !prev.sidebarHidden }));
            },
        },
        {
            id: KeyboardShortcutId.TOGGLE_PANEL,
            label: shortcutDescriptions[KeyboardShortcutId.TOGGLE_PANEL],
            description: uiText("하단 패널을 열거나 닫습니다"),
            shortcut: formatKeyCombo(
                getShortcut(KeyboardShortcutId.TOGGLE_PANEL),
            ),
            category: "Layout",
            keywords: ["panel", "bottom", "터미널"],
            action: toggleTerminal,
        },
        {
            id: KeyboardShortcutId.REOPEN_CLOSED_TAB,
            label: shortcutDescriptions[KeyboardShortcutId.REOPEN_CLOSED_TAB],
            description: uiText("가장 최근에 닫은 탭을 다시 엽니다"),
            shortcut: formatKeyCombo(
                getShortcut(KeyboardShortcutId.REOPEN_CLOSED_TAB),
            ),
            category: "Navigation",
            keywords: ["reopen", "tab", "undo close", "복원"],
            action: () => {
                const lastClosed = closedTabs[closedTabs.length - 1];
                if (!lastClosed) return;
                setClosedTabs((prev) => prev.slice(0, -1));
                handlePushPath(lastClosed);
            },
        },
        {
            id: KeyboardShortcutId.TOGGLE_PIN_CURRENT_TAB,
            label: shortcutDescriptions[KeyboardShortcutId.TOGGLE_PIN_CURRENT_TAB],
            description: uiText("현재 활성 탭을 고정하거나 해제합니다"),
            shortcut: formatKeyCombo(
                getShortcut(KeyboardShortcutId.TOGGLE_PIN_CURRENT_TAB),
            ),
            category: "Navigation",
            keywords: ["pin", "tab", "current", "고정"],
            action: () => {
                const activePath = selectedPathState.state;
                if (!activePath || !selectedPathState.list.includes(activePath)) return;

                setPinnedTabs((prev) =>
                    prev.includes(activePath)
                        ? prev.filter((path) => path !== activePath)
                        : [activePath, ...prev],
                );
            },
        },
        {
            id: "theme-cycle-next",
            label: uiText("테마 순환: 다음"),
            description: uiText("현재 테마 기준으로 다음 테마로 전환합니다"),
            shortcut: "",
            category: "Theme",
            keywords: ["theme", "next", "cycle", "테마"],
            action: () => {
                setSelectedTheme((prev) => {
                    const current = prev.mode as Exclude<ThemeMode, ThemeMode.CUSTOM>;
                    const currentIndex = THEME_MODE_ORDER.indexOf(current);
                    const nextIndex = currentIndex === -1
                        ? 0
                        : (currentIndex + 1) % THEME_MODE_ORDER.length;
                    return {
                        ...prev,
                        mode: THEME_MODE_ORDER[nextIndex],
                        isVisibleThemeDropdown: false,
                    };
                });
            },
        },
        {
            id: "theme-cycle-prev",
            label: uiText("테마 순환: 이전"),
            description: uiText("현재 테마 기준으로 이전 테마로 전환합니다"),
            shortcut: "",
            category: "Theme",
            keywords: ["theme", "prev", "cycle", "테마"],
            action: () => {
                setSelectedTheme((prev) => {
                    const current = prev.mode as Exclude<ThemeMode, ThemeMode.CUSTOM>;
                    const currentIndex = THEME_MODE_ORDER.indexOf(current);
                    const prevIndex = currentIndex === -1
                        ? 0
                        : (currentIndex - 1 + THEME_MODE_ORDER.length) % THEME_MODE_ORDER.length;
                    return {
                        ...prev,
                        mode: THEME_MODE_ORDER[prevIndex],
                        isVisibleThemeDropdown: false,
                    };
                });
            },
        },
        {
            id: "system-clear-command-history",
            label: uiText("명령 팔레트: 최근/사용 통계 초기화"),
            description: uiText("최근 실행 명령과 추천 계산용 사용 통계를 지웁니다"),
            shortcut: "",
            category: "System",
            keywords: ["palette", "recent", "history", "reset"],
            action: () => {
                setRecentCommandIds([]);
                setUsageStats({});
                try {
                    localStorage.removeItem(RECENT_COMMANDS_STORAGE_KEY);
                    localStorage.removeItem(COMMAND_USAGE_STATS_STORAGE_KEY);
                } catch {
                    // ignore storage errors
                }
            },
        },
        {
            id: "nav-default",
            label: uiText("페이지 이동: Home"),
            description: uiText("메인 홈 페이지로 이동합니다"),
            shortcut: "",
            category: "Navigation",
            keywords: ["home", "main", "default", "홈"],
            action: () => handlePushPath(DEFAULT),
        },
        {
            id: "nav-projects",
            label: uiText("페이지 이동: Projects"),
            description: uiText("프로젝트 페이지로 이동합니다"),
            shortcut: "",
            category: "Navigation",
            keywords: ["project", "work", "portfolio", "프로젝트"],
            action: () => handlePushPath(PROJECTS),
        },
        {
            id: "nav-resume",
            label: uiText("페이지 이동: Resume"),
            description: uiText("이력서 페이지로 이동합니다"),
            shortcut: "",
            category: "Navigation",
            keywords: ["resume", "cv", "이력서"],
            action: () => handlePushPath(RESUME),
        },
        {
            id: "nav-blog",
            label: uiText("페이지 이동: Blog"),
            description: uiText("블로그 목록 페이지로 이동합니다"),
            shortcut: "",
            category: "Navigation",
            keywords: ["blog", "post", "article", "블로그"],
            action: () => handlePushPath(BLOG),
        },
        {
            id: "nav-uses",
            label: uiText("페이지 이동: Uses"),
            description: uiText("사용 도구/환경 페이지로 이동합니다"),
            shortcut: "",
            category: "Navigation",
            keywords: ["uses", "stack", "tool", "도구"],
            action: () => handlePushPath(USES),
        },
        {
            id: "nav-now",
            label: t("pages.now.paletteLabel"),
            description: t("pages.now.paletteDescription"),
            shortcut: "",
            category: "Navigation",
            keywords: ["now", "current", "지금", "요즘", "今"],
            action: () => handlePushPath(NOW),
        },
        {
            id: "nav-changelog",
            label: t("pages.changelog.paletteLabel"),
            description: t("pages.changelog.paletteDescription"),
            shortcut: "",
            category: "Navigation",
            keywords: ["changelog", "history", "release", "pr", "변경", "기록", "変更"],
            action: () => handlePushPath(CHANGELOG),
        },
        {
            id: "nav-contact",
            label: uiText("페이지 이동: Contact"),
            description: uiText("연락처 페이지로 이동합니다"),
            shortcut: "",
            category: "Navigation",
            keywords: ["contact", "email", "mail", "연락"],
            action: () => handlePushPath(CONTACT),
        },
        {
            id: "nav-git-control",
            label: uiText("사이드 패널: Git Control"),
            description: uiText("Git Control 패널을 열거나 닫습니다"),
            shortcut: formatKeyCombo(
                getShortcut(KeyboardShortcutId.TOGGLE_GIT_CONTROL),
            ),
            category: "Navigation",
            keywords: ["git", "commit", "repo", "깃"],
            action: () => {
                setSelectedNav((prev) =>
                    prev === NavType.GIT_CONTROL ? null : NavType.GIT_CONTROL,
                );
            },
        },
        {
            id: "nav-bookmarks",
            label: uiText("사이드 패널: Bookmarks"),
            description: uiText("북마크 패널을 열거나 닫습니다"),
            shortcut: formatKeyCombo(
                getShortcut(KeyboardShortcutId.TOGGLE_BOOKMARKS),
            ),
            category: "Navigation",
            keywords: ["bookmark", "favorite", "북마크"],
            action: () => {
                setSelectedNav((prev) =>
                    prev === NavType.BOOKMARKS ? null : NavType.BOOKMARKS,
                );
            },
        },
        {
            id: "nav-settings",
            label: uiText("사이드 패널: Settings"),
            description: uiText("설정 패널을 열거나 닫습니다"),
            shortcut: formatKeyCombo(
                getShortcut(KeyboardShortcutId.TOGGLE_SETTINGS),
            ),
            category: "Navigation",
            keywords: ["settings", "preferences", "설정"],
            action: () => {
                setSelectedNav((prev) =>
                    prev === NavType.SETTINGS ? null : NavType.SETTINGS,
                );
            },
        },
        ...Object.entries(THEME_LABELS).map(([mode, label]) => ({
            id: `theme-${mode}`,
            label: uiText(label),
            description: uiText("앱 배경 테마를 즉시 전환합니다"),
            shortcut: "",
            category: "Theme" as const,
            keywords: ["theme", "color", "appearance", "테마"],
            action: () => {
                setSelectedTheme((prev) => ({
                    ...prev,
                    mode: mode as Exclude<ThemeMode, ThemeMode.CUSTOM>,
                    isVisibleThemeDropdown: false,
                }));
            },
        })),
        ...Object.entries(LANGUAGE_LABELS).map(([lang, label]) => ({
            id: `lang-${lang}`,
            label: uiText(label),
            description: uiText("사이트 표시 언어를 전환합니다"),
            shortcut: "",
            category: "Language" as const,
            keywords: ["language", "locale", "i18n", "언어"],
            action: () => setLanguage(lang as "ko" | "en" | "ja"),
        })),
        ...contentCommands,
    ];

    // 검색 필터링 (label + description 모두 탐색)
    const getUsageScore = (commandId: string): number => {
        const usage = usageStats[commandId];
        if (!usage) return 0;

        const elapsedDays = (rankingTime - usage.lastUsedAt) / (1000 * 60 * 60 * 24);
        const recencyScore = Math.max(0, 40 - elapsedDays * 4);
        const frequencyScore = Math.min(usage.count * 6, 60);

        return frequencyScore + recencyScore;
    };

    const getQueryScore = (command: Command, q: string): number => {
        const label = command.label.toLowerCase();
        const description = command.description.toLowerCase();
        const category = command.category.toLowerCase();
        const keywords = command.keywords ?? [];

        let score = 0;
        if (label.startsWith(q)) score += 140;
        else if (label.includes(q)) score += 90;

        if (description.startsWith(q)) score += 40;
        else if (description.includes(q)) score += 25;

        if (category.includes(q)) score += 15;

        if (keywords.some((keyword) => keyword.toLowerCase().startsWith(q))) score += 35;
        else if (keywords.some((keyword) => keyword.toLowerCase().includes(q))) score += 20;

        score += getUsageScore(command.id);

        return score;
    };

    const filteredCommands = (() => {
        const q = searchQuery.trim().toLowerCase();

        const searched = commands.filter((cmd) => {
            if (!q) return true;
            return (
                cmd.label.toLowerCase().includes(q) ||
                cmd.description.toLowerCase().includes(q) ||
                cmd.category.toLowerCase().includes(q) ||
                (cmd.keywords ?? []).some((keyword) =>
                    keyword.toLowerCase().includes(q),
                )
            );
        });

        if (q) {
            const ranked = [...searched].sort(
                (a, b) => getQueryScore(b, q) - getQueryScore(a, q),
            );
            if (!showPinnedOnly) return ranked;
            const pinnedSet = new Set(pinnedCommandIds);
            return ranked.filter((command) => pinnedSet.has(command.id));
        }

        const byUsage = [...searched].sort(
            (a, b) => getUsageScore(b.id) - getUsageScore(a.id),
        );

        const pinned = pinnedCommandIds
            .map((id) => byUsage.find((cmd) => cmd.id === id))
            .filter((cmd): cmd is Command => Boolean(cmd));
        const pinnedIds = new Set(pinned.map((cmd) => cmd.id));

        const recent = recentCommandIds
            .map((id) => byUsage.find((cmd) => cmd.id === id))
            .filter((cmd): cmd is Command => cmd !== undefined)
            .filter((cmd) => !pinnedIds.has(cmd.id));

        const recentIds = new Set(recent.map((cmd) => cmd.id));
        const rest = byUsage.filter(
            (cmd) => !pinnedIds.has(cmd.id) && !recentIds.has(cmd.id),
        );

        if (showPinnedOnly) {
            return pinned;
        }

        return [...pinned, ...recent, ...rest];
    })();

    const visibleRows: CommandRow[] = (() => {
        const q = searchQuery.trim();
        const pinnedSet = new Set(pinnedCommandIds);
        const recentSet = new Set(recentCommandIds);
        const indexById = new Map(filteredCommands.map((command, index) => [command.id, index]));

        const rows: CommandRow[] = [];

        const pushCategorySections = (commandsByCategory: Command[]) => {
            CATEGORY_ORDER.forEach((category) => {
                const items = commandsByCategory.filter((command) => command.category === category);
                if (items.length === 0) return;
                rows.push({
                    type: "section",
                    id: `section-category-${category}`,
                    label: t("palette." + category),
                });
                rows.push(
                    ...items.map((command) => ({
                        type: "command" as const,
                        command,
                        index: indexById.get(command.id) ?? 0,
                    })),
                );
            });
        };

        if (q) {
            if (showPinnedOnly) {
                return filteredCommands.map((command, index) => ({
                    type: "command",
                    command,
                    index,
                }));
            }

            pushCategorySections(filteredCommands);
            return rows;
        }

        const pinned = filteredCommands.filter((command) => pinnedSet.has(command.id));
        const recent = filteredCommands.filter(
            (command) => !pinnedSet.has(command.id) && recentSet.has(command.id),
        );
        const all = filteredCommands.filter(
            (command) => !pinnedSet.has(command.id) && !recentSet.has(command.id),
        );
        const recommended = all
            .filter((command) => getUsageScore(command.id) > 0)
            .slice(0, MAX_RECOMMENDED_COMMANDS);
        const recommendedIds = new Set(recommended.map((command) => command.id));
        const allWithoutRecommended = all.filter((command) => !recommendedIds.has(command.id));

        if (pinned.length > 0) {
            rows.push({ type: "section", id: "section-pinned", label: t("palette.pinned") });
            rows.push(
                ...pinned.map((command) => ({
                    type: "command" as const,
                    command,
                    index: indexById.get(command.id) ?? 0,
                })),
            );
        }

        if (!showPinnedOnly && recent.length > 0) {
            rows.push({ type: "section", id: "section-recent", label: t("palette.recent") });
            rows.push(
                ...recent.map((command) => ({
                    type: "command" as const,
                    command,
                    index: indexById.get(command.id) ?? 0,
                })),
            );
        }

        if (!showPinnedOnly && recommended.length > 0) {
            rows.push({ type: "section", id: "section-recommended", label: t("palette.recommended") });
            rows.push(
                ...recommended.map((command) => ({
                    type: "command" as const,
                    command,
                    index: indexById.get(command.id) ?? 0,
                })),
            );
        }

        if (!showPinnedOnly && allWithoutRecommended.length > 0) {
            rows.push({ type: "section", id: "section-all", label: t("palette.all") });
            rows.push(
                ...allWithoutRecommended.map((command) => ({
                    type: "command" as const,
                    command,
                    index: indexById.get(command.id) ?? 0,
                })),
            );
        }

        return rows;
    })();

    // 방향키는 화면에 보이는 순서(카테고리·섹션별 묶음)를 따라야 하므로 렌더 순서대로의 index 목록을 사용
    const navOrder = visibleRows.flatMap((row) => (row.type === "command" ? [row.index] : []));
    // selectedIndex -1(초기화) 또는 목록에서 사라진 값이면 화면상 첫 행을 선택
    const activeIndex = navOrder.includes(selectedIndex) ? selectedIndex : (navOrder[0] ?? 0);
    const moveSelection = (delta: 1 | -1) => {
        const position = navOrder.indexOf(activeIndex);
        const next = navOrder[Math.min(navOrder.length - 1, Math.max(0, position + delta))];
        if (next !== undefined) setSelectedIndex(next);
    };

    // 선택된 행이 목록 스크롤 영역(max-h-96) 밖으로 나가지 않게 함
    useEffect(() => {
        if (!isVisibleCommandPalette) return;
        document.getElementById(`command-${activeIndex}`)?.scrollIntoView({ block: "nearest" });
    }, [activeIndex, isVisibleCommandPalette]);

    // 팔레트가 열릴 때 입력창 포커스
    useEffect(() => {
        if (isVisibleCommandPalette && inputRef.current) {
            inputRef.current.focus();
        }
    }, [isVisibleCommandPalette]);

    // 키보드 네비게이션
    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.altKey && e.key.toLowerCase() === "p") {
            e.preventDefault();
            setShowPinnedOnly((prev) => !prev);
            setSelectedIndex(-1);
            return;
        }

        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
            e.preventDefault();
            const selectedCommand = filteredCommands[activeIndex];
            if (!selectedCommand || isContentCommand(selectedCommand)) return;
            togglePinnedCommand(selectedCommand.id);
            return;
        }

        if (e.key === "ArrowDown") {
            e.preventDefault();
            moveSelection(1);
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            moveSelection(-1);
        } else if (e.key === "Enter") {
            e.preventDefault();
            executeCommand(filteredCommands[activeIndex], performance.timeOrigin + e.timeStamp);
        } else if (e.key === "Escape") {
            e.preventDefault();
            closeCommandPalette();
        }
    };

    const executeCommand = (command: Command | undefined, now: number) => {
        if (command && command.action) {
            command.action();

            // 실행 직후 팔레트가 닫히며 unmount 되면 state updater 가 실행되지 않으므로,
            // 다음 값을 먼저 계산해 저장소에 즉시 기록한 뒤 state 를 갱신
            const current = usageStats[command.id];
            const nextStats: CommandUsageStats = {
                ...usageStats,
                [command.id]: { count: (current?.count ?? 0) + 1, lastUsedAt: now },
            };
            const nextRecent = [command.id, ...recentCommandIds.filter((id) => id !== command.id)].slice(0, MAX_RECENT_COMMANDS);
            try {
                const nextStorage: CommandUsageStorage = { version: COMMAND_USAGE_STORAGE_VERSION, stats: nextStats };
                localStorage.setItem(COMMAND_USAGE_STATS_STORAGE_KEY, JSON.stringify(nextStorage));
                localStorage.setItem(RECENT_COMMANDS_STORAGE_KEY, JSON.stringify(nextRecent));
            } catch {
                // ignore storage errors
            }
            setUsageStats(nextStats);
            setRecentCommandIds(nextRecent);
        }
        closeCommandPalette();
    };

    const togglePinnedCommand = (commandId: string) => {
        setPinnedCommandIds((prev) => {
            const next = prev.includes(commandId)
                ? prev.filter((id) => id !== commandId)
                : [commandId, ...prev].slice(0, MAX_PINNED_COMMANDS);
            try {
                localStorage.setItem(
                    PINNED_COMMANDS_STORAGE_KEY,
                    JSON.stringify(next),
                );
            } catch {
                // ignore storage errors
            }
            return next;
        });
    };

    const closeCommandPalette = () => {
        setIsVisibleCommandPalette(false);
        setSearchQuery("");
        setSelectedIndex(-1);
        setShowPinnedOnly(false);
    };

    if (!isVisibleCommandPalette) return null;

    return (
        <Portal>
        {/* 백드롭 클릭 닫기는 마우스 보조 동작이며, 키보드는 input의 Escape(handleKeyDown)로 닫힘 */}
        {/* eslint-disable-next-line jsx-a11y-x/click-events-have-key-events, jsx-a11y-x/no-noninteractive-element-interactions */}
        <div
            className="fixed inset-0 z-50 flex items-start justify-center bg-inverse/50 pt-[calc(var(--safe-top)+3rem)] sm:pt-16 md:pt-24 px-4"
            onClick={(e) => { if (e.target === e.currentTarget) closeCommandPalette(); }}
            role="dialog"
            aria-modal="true"
            aria-label={uiText("명령 팔레트")}
        >
            <div
                ref={containerRef}
                className="w-full max-w-sm sm:max-w-lg md:max-w-2xl rounded-lg bg-panel shadow-2xl"
            >
                {/* 검색 입력 */}
                <div className="border-b border-line p-4">
                    <input
                        ref={inputRef}
                        type="text"
                        value={searchQuery}
                        onChange={(e) => {
                            setSearchQuery(e.target.value);
                            setSelectedIndex(-1);
                        }}
                        onKeyDown={handleKeyDown}
                        placeholder={uiText("명령을 입력하세요...")}
                        className="w-full rounded-sm bg-transparent text-foreground outline-none placeholder:text-muted focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4 focus-visible:ring-offset-panel"
                        role="combobox" aria-haspopup="grid"
                        aria-expanded="true"
                        aria-controls="command-list"
                        aria-activedescendant={filteredCommands.length ? `command-${activeIndex}` : undefined}
                        aria-label={uiText("명령 팔레트")}
                    />
                    {showPinnedOnly && (
                        <div className="mt-2 inline-flex items-center rounded border border-primary px-2 py-1 text-2xs text-primary">
                            {t("palette.pinnedOnly")}
                        </div>
                    )}
                </div>

                {/* 명령 목록 */}
                <div
                    id="command-list"
                    className="max-h-96 overflow-y-auto"
                    role={filteredCommands.length ? "grid" : undefined} aria-label={uiText("명령 팔레트")}
                >
                    {filteredCommands.length === 0 ? (
                        <div className="p-4 text-center text-muted">
                            {uiText("명령을 찾을 수 없습니다")}</div>
                    ) : (
                        visibleRows.map((row) => {
                            if (row.type === "section") {
                                return (
                                    <div
                                        key={row.id}
                                        className="px-4 py-2 text-2xs uppercase tracking-[0.08em] text-muted bg-panel border-y border-line"
                                    >
                                        {row.label}
                                    </div>
                                );
                            }

                            const { command, index } = row;
                            const isSelected = index === activeIndex;
                            const isPinned = pinnedCommandIds.includes(command.id);

                            return (
                                // grid 패턴: 포커스는 input에 두고 aria-activedescendant + 방향키/Enter로 행을 조작
                                // eslint-disable-next-line jsx-a11y-x/click-events-have-key-events, jsx-a11y-x/interactive-supports-focus
                                <div
                                    key={command.id}
                                    id={`command-${index}`}
                                    onClick={(event) => executeCommand(command, performance.timeOrigin + event.timeStamp)}
                                    onMouseEnter={() => setSelectedIndex(index)}
                                    className={`flex w-full items-center justify-between px-4 py-2.5 text-left ${isSelected
                                        ? "bg-primary/12 text-foreground"
                                        : "text-foreground hover:bg-panel"
                                        }`}
                                    role="row"
                                    aria-selected={isSelected}
                                >
                                    <span role="gridcell" className="flex flex-col gap-0.5 min-w-0">
                                        <span className="text-sm flex items-center gap-2">
                                            <Highlight text={command.label} query={searchQuery} />
                                            <span className="rounded px-1.5 py-0.5 text-2xs leading-none bg-foreground/10 text-foreground">
                                                {t("palette." + command.category)}
                                            </span>
                                        </span>
                                        <span className={`text-xs truncate ${isSelected ? "text-muted" : "text-muted"}`}>
                                            <Highlight text={command.description} query={searchQuery} />
                                        </span>
                                    </span>

                                    <span role="gridcell" className="flex items-center gap-2 shrink-0 ml-4">
                                        {!isContentCommand(command) && <button type="button"
                                            onClick={(event) => {
                                                event.preventDefault();
                                                event.stopPropagation();
                                                togglePinnedCommand(command.id);
                                            }}
                                            aria-label={uiText(isPinned ? "고정 해제" : "명령 고정")}
                                            title={isPinned ? uiText("고정 해제") : uiText("명령 고정")}
                                            className={`cursor-pointer inline-flex h-6 min-w-6 items-center justify-center rounded px-1.5 text-2xs transition-colors ${isPinned
                                                ? "text-primary bg-foreground/5"
                                                : "text-muted hover:text-muted hover:bg-foreground/10"
                                                }`}
                                        >
                                            {isPinned ? "★" : "☆"}
                                        </button>}
                                        <span className="text-xs text-muted">
                                            {command.shortcut || command.quickHint || ""}
                                        </span>
                                    </span>
                                </div>
                            );
                        })
                    )}
                </div>

                {/* 하단 정보 */}
                <div className="border-t border-line px-4 py-2 text-xs text-muted">
                    {uiText("↑↓로 이동 • Enter로 실행 • Ctrl/Cmd+K로 Pin • Alt+P로 Pinned 필터 • ESC로 닫기")}</div>
            </div>
        </div></Portal>
    );
};
