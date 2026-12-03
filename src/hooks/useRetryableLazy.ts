import { lazy, useState, type ComponentType, type LazyExoticComponent } from "react";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyComponent = ComponentType<any>;

export type RetryableLazy<T extends AnyComponent> = {
    current: LazyExoticComponent<T>;
    reset: () => void;
};

/**
 * React.lazy는 실패한 import를 세션 내내 캐시하므로, 실패 시 새 lazy로 교체할 수 있게 감싼 모듈 레벨 홀더.
 * 성공한 경우에는 기존처럼 하나의 lazy를 공유해 재마운트 시 Suspense 깜빡임이 없음
 */
export function retryableLazy<T extends AnyComponent>(load: () => Promise<{ default: T }>): RetryableLazy<T> {
    const holder: RetryableLazy<T> = {
        current: lazy(load),
        reset: () => { holder.current = lazy(load); },
    };
    return holder;
}

/**
 * - markFailed: 이후 마운트(다른 글 등)가 새로 로드를 시도하도록 홀더만 교체
 * - retry: 현재 인스턴스도 새 lazy로 교체 (attempt는 LazyErrorBoundary의 key로 사용)
 */
export function useRetryableLazy<T extends AnyComponent>(holder: RetryableLazy<T>) {
    const [state, setState] = useState(() => ({ Component: holder.current, attempt: 0 }));
    const markFailed = () => holder.reset();
    const retry = () => setState((prev) => ({ Component: holder.current, attempt: prev.attempt + 1 }));
    return { Component: state.Component, attempt: state.attempt, markFailed, retry };
}
