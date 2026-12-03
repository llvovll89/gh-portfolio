import { useEffect } from "react";

// 열린 모달 수 — 팔레트·단축키 안내가 겹쳐 열리고 임의 순서로 닫혀도 마지막 모달이 닫힐 때만 원복
let openCount = 0;
let restore: (() => void) | null = null;

function lockBackground() {
    if (openCount++ > 0) return;
    const root = document.getElementById("root");
    const previousInert = root?.inert ?? false;
    const previousOverflow = document.body.style.overflow;
    if (root) root.inert = true;
    document.body.style.overflow = "hidden";
    restore = () => {
        if (root) root.inert = previousInert;
        document.body.style.overflow = previousOverflow;
    };
}

function unlockBackground() {
    if (openCount === 0 || --openCount > 0) return;
    restore?.();
    restore = null;
}

/** Dialogs rendered in a Portal keep the underlying app out of keyboard and screen-reader navigation. */
export function useModalBackground(open: boolean) {
    useEffect(() => {
        if (!open) return;
        lockBackground();
        return unlockBackground;
    }, [open]);
}
