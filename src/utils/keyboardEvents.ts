import { getShortcut } from "./shortcutConfig";
import { NavType } from "@/components/aside/constants/Nav.type";
import type { submitCliCommandType } from "@/context/KeyboardState";
import {
    ESC_DOUBLE_PRESS_TIMEOUT,
    LAYOUT_HEIGHTS,
    matchesKeyCombination,
} from "@/constants/keyboardConstants";
import { KeyboardShortcutId } from "@/types/Keyboard.types";
import type {
    BooleanStateHandler,
    CliCommandHandler,
    LayoutStateHandler,
    MultiStateHandler,
    NavStateHandler,
    TerminalStateHandler,
} from "@/types/Keyboard.types";

/**
 * Footer UI 토글 핸들러
 * @param event 키보드 이벤트
 * @param setLayoutState 레이아웃 전역 state
 * @param setIsTerminalVisible 터미널 표시 상태
 * @description Ctrl + ` 로 터미널을 열고 닫음
 */
export const handleToggleFooterUI: TerminalStateHandler = (
    event,
    setLayoutState,
    setIsTerminalVisible,
) => {
    const combo = getShortcut(KeyboardShortcutId.TOGGLE_FOOTER);

    if (matchesKeyCombination(event, combo)) {
        event.preventDefault();

        setIsTerminalVisible((prev) => {
            const newVisibility = !prev;

            if (newVisibility) {
                // 터미널을 표시하고 열기
                setLayoutState((prevLayout) => ({
                    ...prevLayout,
                    resizeFooterHeight: LAYOUT_HEIGHTS.FOOTER_OPEN,
                }));
            } else {
                // 터미널 숨기기
                setLayoutState((prevLayout) => ({
                    ...prevLayout,
                    resizeFooterHeight: LAYOUT_HEIGHTS.FOOTER_COLLAPSED,
                }));
            }

            return newVisibility;
        });
    }
};

/**
 * 키보드 단축키 정보 모달 토글 핸들러
 * @param event 키보드 이벤트
 * @param setIsVisibleKeyboardInfo 키보드 단축키 정보 모달 전역 state
 * @description Ctrl + F12로 키보드 단축키 정보 모달을 토글함
 */
export const handleCloseKeyboardInfoUI: BooleanStateHandler = (
    event,
    setState,
) => {
    const combo =
        getShortcut(KeyboardShortcutId.TOGGLE_KEYBOARD_INFO);

    if (matchesKeyCombination(event, combo)) {
        event.preventDefault();
        setState((prev) => !prev);
    }
};

let sidebarInstantFrame = 0;

/**
 * 단축키로 사이드바 너비가 바뀔 때 전환 없이 즉시 반영
 * 반복해서 누르는 동작이라 전환이 느리게 느껴지고, 너비 전환은 프레임마다 레이아웃을 다시 계산함
 */
const skipSidebarTransition = () => {
    const root = document.documentElement;
    root.dataset.sidebarInstant = "true";
    // 키를 누르고 있으면 앞선 호출의 해제가 뒤 호출의 표시를 지우므로 취소 후 다시 예약
    cancelAnimationFrame(sidebarInstantFrame);
    // 새 너비가 전환 없이 한 번 그려진 다음 프레임에 해제
    sidebarInstantFrame = requestAnimationFrame(() => {
        sidebarInstantFrame = requestAnimationFrame(() => { delete root.dataset.sidebarInstant; });
    });
};

/**
 * Nav 패널 토글 핸들러 팩토리
 * 매치 시 true, 미매치 시 false 반환 (호출부에서 short-circuit 가능)
 */
const createNavToggleHandler = (
    shortcutId: KeyboardShortcutId,
    navType: NavType,
): NavStateHandler =>
    (event, setSelectedNav) => {
        if (matchesKeyCombination(event, getShortcut(shortcutId))) {
            event.preventDefault();
            skipSidebarTransition();
            setSelectedNav((prev) => (prev === navType ? null : navType));
            return true;
        }
        return false;
    };

export const handleActiveFolderUI = createNavToggleHandler(KeyboardShortcutId.TOGGLE_FOLDER, NavType.FOLDER);
export const handleActiveSearchUI = createNavToggleHandler(KeyboardShortcutId.TOGGLE_SEARCH, NavType.SEARCH);
export const handleActiveGitControlUI = createNavToggleHandler(KeyboardShortcutId.TOGGLE_GIT_CONTROL, NavType.GIT_CONTROL);
export const handleActiveBookmarksUI = createNavToggleHandler(KeyboardShortcutId.TOGGLE_BOOKMARKS, NavType.BOOKMARKS);
export const handleActiveSettingsUI = createNavToggleHandler(KeyboardShortcutId.TOGGLE_SETTINGS, NavType.SETTINGS);

/**
 * CLI 입력 이벤트 핸들러
 * @param event 키보드 이벤트
 * @param setSubmitCliCommand CLI 커맨드 제출 state
 * @description Ctrl + Enter로 CLI 명령을 실행함
 */
export const handleCliEnterEvent: CliCommandHandler = (
    event,
    setSubmitCliCommand,
) => {
    const combo = getShortcut(KeyboardShortcutId.CLI_ENTER);

    if (matchesKeyCombination(event, combo)) {
        event.preventDefault();
        const target = event.target as HTMLTextAreaElement;

        // textarea 가 아닌 요소(value가 undefined)면 무시 — undefined 세팅으로 콘솔 출력이 지워지는 버그 방지
        if (typeof target.value !== "string") return;

        setSubmitCliCommand((prev) => ({
            ...prev,
            isVisibleCommandUi: true,
            value: target.value,
        }));
    }
};

/**
 * ESC 더블 프레스 핸들러 팩토리
 * 모듈 레벨 변수 대신 클로저를 사용하여 상태 관리
 */
const createEscapeHandler = () => {
    let escPressCount = 0;
    let escTimer: ReturnType<typeof setTimeout> | null = null;

    return (
        event: KeyboardEvent,
        setSubmitCliCommand: React.Dispatch<
            React.SetStateAction<submitCliCommandType>
        >,
        setIsVisibleKeyboardInfo: React.Dispatch<
            React.SetStateAction<boolean>
        >,
    ) => {
        const combo = getShortcut(KeyboardShortcutId.ALL_CLEAR);

        if (matchesKeyCombination(event, combo)) {
            event.preventDefault();

            escPressCount++;

            if (escTimer) {
                clearTimeout(escTimer);
            }

            if (escPressCount === 2) {
                // 모든 모달 및 입력 창 닫기
                setSubmitCliCommand({ value: "", isVisibleCommandUi: false });
                setIsVisibleKeyboardInfo(false);
                escPressCount = 0;
            } else {
                escTimer = setTimeout(() => {
                    escPressCount = 0;
                }, ESC_DOUBLE_PRESS_TIMEOUT);
            }
        }
    };
};

/**
 * 모든 모달/입력 모드 닫기 핸들러
 * @description ESC를 500ms 내에 2번 눌러야 작동함
 */
export const handleAllClear: MultiStateHandler = createEscapeHandler();

/**
 * 사이드바 토글 핸들러 (새로운 단축키)
 * @param event 키보드 이벤트
 * @param setLayoutState 레이아웃 전역 state
 * @description Ctrl + B로 사이드바를 토글함
 */
export const handleToggleSidebarUI: LayoutStateHandler = (
    event,
    setLayoutState,
) => {
    const combo = getShortcut(KeyboardShortcutId.TOGGLE_SIDEBAR);

    if (matchesKeyCombination(event, combo)) {
        event.preventDefault();

        skipSidebarTransition();
        // 너비는 Aside 가 숨김 여부·패널 열림 상태로 계산 (너비를 직접 0↔250 으로 바꾸면 패널이 닫혀 있을 때 빈 공간이 생김)
        setLayoutState((prev) => ({ ...prev, sidebarHidden: !prev.sidebarHidden }));
    }
};

/**
 * 하단 패널 토글 핸들러 (새로운 단축키)
 * @param event 키보드 이벤트
 * @param setLayoutState 레이아웃 전역 state
 * @param setIsTerminalVisible 터미널 표시 상태
 * @description Ctrl + J로 하단 패널을 토글함 (footer와 유사)
 */
export const handleTogglePanelUI: TerminalStateHandler = (
    event,
    setLayoutState,
    setIsTerminalVisible,
) => {
    const combo = getShortcut(KeyboardShortcutId.TOGGLE_PANEL);

    if (matchesKeyCombination(event, combo)) {
        event.preventDefault();

        setIsTerminalVisible((prev) => {
            const newVisibility = !prev;

            if (newVisibility) {
                // 터미널을 표시하고 열기
                setLayoutState((prevLayout) => ({
                    ...prevLayout,
                    resizeFooterHeight: LAYOUT_HEIGHTS.FOOTER_OPEN,
                }));
            } else {
                // 터미널 숨기기
                setLayoutState((prevLayout) => ({
                    ...prevLayout,
                    resizeFooterHeight: LAYOUT_HEIGHTS.FOOTER_COLLAPSED,
                }));
            }

            return newVisibility;
        });
    }
};

/**
 * 명령 팔레트 토글 핸들러 (새로운 단축키)
 * @param event 키보드 이벤트
 * @param setIsVisibleCommandPalette 명령 팔레트 가시성 state
 * @description Ctrl + Shift + P로 명령 팔레트를 토글함
 */
export const handleToggleCommandPalette: BooleanStateHandler = (
    event,
    setState,
) => {
    const combo =
        getShortcut(KeyboardShortcutId.COMMAND_PALETTE);

    if (matchesKeyCombination(event, combo)) {
        event.preventDefault();
        setState((prev) => !prev);
    }
};

/**
 * 풀스크린 토글 핸들러
 * @param event 키보드 이벤트
 * @description F11로 전체 화면을 토글함
 */
export const handleToggleFullscreen = (event: KeyboardEvent) => {
    const combo = getShortcut(KeyboardShortcutId.TOGGLE_FULLSCREEN);

    if (matchesKeyCombination(event, combo)) {
        event.preventDefault();

        // window 객체에 있는 toggleFullscreen 함수 호출 (Header 컴포넌트에서 등록)
        if (typeof window.toggleFullscreen === "function") {
            window.toggleFullscreen();
        }
    }
};

/**
 * 마지막으로 닫은 탭 다시 열기 핸들러
 * @description Ctrl + Shift + T로 최근에 닫은 탭을 복원
 */
export const handleReopenClosedTab = (
    event: KeyboardEvent,
    closedTabs: string[],
    setClosedTabs: React.Dispatch<React.SetStateAction<string[]>>,
    setSelectedPathState: React.Dispatch<
        React.SetStateAction<{ list: string[]; state: string }>
    >,
    navigate: (path: string) => void,
) => {
    const combo =
        getShortcut(KeyboardShortcutId.REOPEN_CLOSED_TAB);

    if (!matchesKeyCombination(event, combo)) return;

    event.preventDefault();

    const lastClosedTab = closedTabs[closedTabs.length - 1];
    if (!lastClosedTab) return;

    setClosedTabs((prev) => prev.slice(0, -1));
    setSelectedPathState((prev) => ({
        ...prev,
        list: prev.list.includes(lastClosedTab)
            ? prev.list
            : [...prev.list, lastClosedTab],
        state: lastClosedTab,
    }));
    navigate(lastClosedTab);
};

/**
 * 현재 활성 탭 고정/해제 핸들러
 * @description Ctrl + Alt + P로 현재 탭을 고정 또는 해제
 */
export const handleTogglePinCurrentTab = (
    event: KeyboardEvent,
    selectedPathState: { list: string[]; state: string },
    setPinnedTabs: React.Dispatch<React.SetStateAction<string[]>>,
) => {
    const combo =
        getShortcut(KeyboardShortcutId.TOGGLE_PIN_CURRENT_TAB);

    if (!matchesKeyCombination(event, combo)) return;

    event.preventDefault();

    const activePath = selectedPathState.state;
    if (!activePath || !selectedPathState.list.includes(activePath)) return;

    setPinnedTabs((prev) =>
        prev.includes(activePath)
            ? prev.filter((path) => path !== activePath)
            : [activePath, ...prev],
    );
};
