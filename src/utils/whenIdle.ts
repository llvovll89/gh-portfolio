/**
 * 첫 화면 로드(load 이벤트)가 끝나고 브라우저가 한가해졌을 때 한 번 실행 — 급하지 않은 SDK 로드용.
 * maxWait(ms)를 주면 느린 네트워크로 load 가 늦어져도 그 시간 뒤에는 실행
 */
export function whenIdle(task: () => void, maxWait?: number) {
    let started = false;
    const start = () => {
        if (started) return;
        started = true;
        task();
    };
    // Safari 일부 버전은 requestIdleCallback 미지원 → setTimeout 대체
    const run = () => (typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(start, { timeout: 5000 }) : window.setTimeout(start, 2000));
    if (document.readyState === "complete") run();
    else window.addEventListener("load", run, { once: true });
    if (maxWait !== undefined) window.setTimeout(start, maxWait);
}
