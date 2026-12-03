import { Component, type ReactNode } from "react";

type Props = { children: ReactNode; fallback?: ReactNode; onError?: (error: unknown) => void };
type State = { hasError: boolean };

/**
 * 선택적 lazy 영역(오버레이·댓글 등) 전용 경계 — 청크 로드 실패가 앱/페이지 전체 오류 화면으로 번지지 않게 막음.
 * 오류 보고는 createRoot의 onCaughtError가 담당. 복구는 상위에서 key를 바꿔 재마운트
 */
export class LazyErrorBoundary extends Component<Props, State> {
    state: State = { hasError: false };
    static getDerivedStateFromError(): State { return { hasError: true }; }
    componentDidCatch(error: unknown) { this.props.onError?.(error); }
    render() {
        if (this.state.hasError) return this.props.fallback ?? null;
        return this.props.children;
    }
}
