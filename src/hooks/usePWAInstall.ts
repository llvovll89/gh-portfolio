import { useEffect, useState } from "react";

/**
 * idle           - 표시 조건 미충족 (이미 설치됨 / 닫음 / 데스크탑)
 * android        - Chrome/Edge/Samsung Internet: 네이티브 설치 프롬프트 가능
 * android-manual - Firefox 등 beforeinstallprompt 미지원 Android 브라우저
 * ios-safari     - iOS Safari: 공유 → 홈 화면에 추가 가이드
 * ios-chrome     - iOS Chrome: 공유 버튼 → 홈 화면에 추가 가이드
 * ios-other      - iOS Firefox 등: Safari에서 열도록 안내
 * installed      - 이미 설치됨
 */
export type InstallState =
    | { status: "idle" }
    | { status: "android"; prompt: () => void }
    | { status: "android-manual" }
    | { status: "ios-safari" }
    | { status: "ios-chrome" }
    | { status: "ios-other" }
    | { status: "installed" };

const DISMISSED_KEY = "pwa-install-dismissed";
const DISMISSED_DURATION = 1000 * 60 * 60 * 24 * 90; // 90일
const FIRST_SEEN_KEY = "pwa-first-seen";
const RETURNING_AFTER = 1000 * 60 * 60 * 24; // 하루

function isIos() {
    return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function isIosSafari() {
    const ua = navigator.userAgent;
    return isIos() && /safari/i.test(ua) && !/crios|fxios|opios|chrome|edgios/i.test(ua);
}

function isIosChrome() {
    return isIos() && /crios/i.test(navigator.userAgent);
}

function isInStandaloneMode() {
    return (
        window.matchMedia("(display-mode: standalone)").matches ||
        ("standalone" in navigator && (navigator as { standalone?: boolean }).standalone === true)
    );
}

function isDismissed() {
    try {
        const raw = localStorage.getItem(DISMISSED_KEY);
        if (!raw) return false;
        return Date.now() - Number(raw) < DISMISSED_DURATION;
    } catch {
        return false;
    }
}

/** 처음 온 사람에게는 화면을 가리는 설치 안내를 띄우지 않고, 하루 뒤에도 다시 찾은 사람에게만 권함 */
function isReturningVisitor() {
    try {
        const firstSeen = Number(localStorage.getItem(FIRST_SEEN_KEY));
        return firstSeen > 0 && Date.now() - firstSeen >= RETURNING_AFTER;
    } catch {
        return false;
    }
}

function rememberFirstVisit() {
    try {
        if (!localStorage.getItem(FIRST_SEEN_KEY)) localStorage.setItem(FIRST_SEEN_KEY, String(Date.now()));
    } catch {
        // 저장소 차단 환경에서는 안내를 띄우지 않음
    }
}

function computeInitialStatus(): InstallState {
    if (isInStandaloneMode()) return { status: "installed" };
    if (isDismissed() || !isReturningVisitor()) return { status: "idle" };
    if (isIos()) {
        if (isIosSafari()) return { status: "ios-safari" };
        if (isIosChrome()) return { status: "ios-chrome" };
        return { status: "ios-other" };
    }
    return { status: "idle" };
}

export function usePWAInstall() {
    const [state, setState] = useState<InstallState>(computeInitialStatus);

    function dismiss() {
        try {
            localStorage.setItem(DISMISSED_KEY, String(Date.now()));
        } catch {
            // ignore
        }
        setState({ status: "idle" });
    }

    useEffect(rememberFirstVisit, []);

    useEffect(() => {
        // 설치됨/닫음/iOS 여부는 초기 상태 계산에서 이미 반영됨 - android 네이티브 프롬프트 대기만 남음
        if (isInStandaloneMode() || isDismissed() || isIos()) return;

        // Android/Chrome/Edge/Samsung Internet: 네이티브 프롬프트 대기
        let fired = false;
        const returning = isReturningVisitor();
        const handler = (e: Event) => {
            fired = true;
            // 브라우저 기본 설치 바도 첫 방문에는 막음
            e.preventDefault();
            if (!returning) return;
            const deferredPrompt = e as BeforeInstallPromptEvent;
            setState({
                status: "android",
                prompt: () => {
                    void (async () => {
                        await deferredPrompt.prompt();
                        const choice = await deferredPrompt.userChoice;
                        if (choice.outcome === "accepted") {
                            setState({ status: "installed" });
                        } else {
                            dismiss();
                        }
                    })();
                },
            });
        };

        window.addEventListener("beforeinstallprompt", handler);

        // 이벤트가 발생하지 않는 브라우저(Firefox 등) → 3초 후 수동 안내
        const fallbackTimer = setTimeout(() => {
            if (!fired && returning && !isInStandaloneMode()) {
                setState({ status: "android-manual" });
            }
        }, 3000);

        return () => {
            window.removeEventListener("beforeinstallprompt", handler);
            clearTimeout(fallbackTimer);
        };
    }, []);

    return { state, dismiss };
}

interface BeforeInstallPromptEvent extends Event {
    prompt(): Promise<void>;
    userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}
