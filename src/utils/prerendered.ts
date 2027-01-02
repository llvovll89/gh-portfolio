import { layOutWholeArticle } from "./scrollToHeading";

const contentElement = () => document.getElementById("seo-content");

/** 앱을 받기 전부터 글을 화면에 보여 주고 있는지 (build/seo.ts 가 글 페이지에만 boot-article 을 붙임) */
export const isShowingPrerenderedArticle = () => contentElement()?.classList.contains("boot-article") ?? false;

/** 정적 HTML 콘텐츠와 HTML 로딩 표시를 제거 — 앱 화면이 준비된 뒤 페인트 전에 호출 */
export function removePrerendered() {
    contentElement()?.remove();
    // 이후 오류로 #root 가 비어도 로딩 표시가 다시 화면을 덮지 않게 함
    document.getElementById("boot-loading")?.remove();
}

/** 미리 보여 주던 글을 앱이 그린 글로 교체. 읽던 위치는 화면 맨 위에 걸린 문단을 기준으로 맞춤 (글꼴이 달라 높이가 조금씩 다름) */
export function replacePrerenderedArticle(container: HTMLElement) {
    const content = contentElement();
    if (content && isShowingPrerenderedArticle() && content.scrollTop > 0) {
        layOutWholeArticle(container);
        const blocks = (root: HTMLElement) => [...root.querySelectorAll("article > *")];
        const offset = (element: Element, root: HTMLElement) => element.getBoundingClientRect().top - root.getBoundingClientRect().top;
        const top = content.getBoundingClientRect().top;
        const index = blocks(content).findIndex(block => block.getBoundingClientRect().bottom > top);
        const before = blocks(content)[index];
        const after = blocks(container)[index];
        container.scrollTop = before && after ? offset(after, container) - offset(before, content) : content.scrollTop;
    }
    removePrerendered();
}
