import { useSyncExternalStore } from "react";

export type GitSummaryItem = {
    repo: string;
    type: "issue" | "pr";
    number: number;
    title: string;
    url: string;
};

export type GitSummary = { openCount: number; items: GitSummaryItem[] };

const EMPTY_SUMMARY: GitSummary = { openCount: 0, items: [] };

/**
 * Git 패널이 집계한 열린 이슈·PR 요약의 마지막 값.
 * 일회성 이벤트와 달리 나중에 마운트되는 구독자(문제 탭·Navbar 배지)도 같은 값을 바로 읽음
 */
let summary: GitSummary = EMPTY_SUMMARY;
const listeners = new Set<() => void>();

export function publishGitSummary(items: GitSummaryItem[]): void {
    summary = { openCount: items.length, items };
    listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}

export function useGitSummary(): GitSummary {
    return useSyncExternalStore(subscribe, () => summary, () => EMPTY_SUMMARY);
}
