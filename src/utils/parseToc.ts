export type TocItem = {
    id: string;
    text: string;
    level: 2 | 3;
};

export function slugifyHeading(text: string): string {
    return text
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9\-가-힣]/g, "")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");
}

/** 목차에는 렌더된 제목처럼 보이도록 인라인 마크다운 기호(`코드`, **굵게**, [링크](주소))를 걷어 냄 */
function plainHeading(text: string): string {
    return text.trim()
        .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
        .replace(/\*\*([^*]+)\*\*/g, "$1")
        .replace(/`([^`]+)`/g, "$1");
}

/**
 * 글에 직접 쓴 '목차' 목록은 화면의 목차와 겹치므로 본문에서 뺌 (원본 마크다운은 그대로 둠).
 * 목차 제목부터 다음 제목 또는 구분선까지가 범위이고, 뒤따르는 구분선도 함께 제거
 */
export function stripManualToc(markdown: string): string {
    const lines = markdown.split("\n");
    let inFence = false;
    const start = lines.findIndex(line => {
        if (/^\s{0,3}(`{3,}|~{3,})/.test(line)) inFence = !inFence;
        return !inFence && /^#{1,3}\s+(목차|table of contents|contents)\s*$/i.test(line);
    });
    if (start < 0) return markdown;
    const isRule = (line: string) => /^-{3,}\s*$/.test(line);
    let end = start + 1;
    while (end < lines.length && !/^#{1,6}\s/.test(lines[end]) && !isRule(lines[end])) end++;
    if (end < lines.length && isRule(lines[end])) end++;
    return [...lines.slice(0, start), ...lines.slice(end)].join("\n");
}

export function parseToc(markdown: string): TocItem[] {
    const lines = markdown.split("\n");
    const items: TocItem[] = [];
    const idCounts = new Map<string, number>();
    // 코드 블록 안의 `## 주석` 은 실제 제목이 아니므로 제외 (렌더러의 id 순번과 어긋나지 않도록)
    let fence: string | null = null;

    for (const line of lines) {
        const fenceMatch = line.match(/^\s{0,3}(`{3,}|~{3,})/);
        if (fenceMatch) {
            const marker = fenceMatch[1];
            if (fence === null) fence = marker;
            else if (marker[0] === fence[0] && marker.length >= fence.length) fence = null;
            continue;
        }
        if (fence !== null) continue;

        // h3 먼저 체크 (## 패턴이 ### 에도 매칭되므로)
        const h3Match = line.match(/^###\s+(.+)/);
        if (h3Match) {
            const text = plainHeading(h3Match[1]);
            const baseId = slugifyHeading(text);
            const count = (idCounts.get(baseId) ?? 0) + 1;
            idCounts.set(baseId, count);
            const id = count > 1 ? `${baseId}-${count}` : baseId;
            items.push({ id, text, level: 3 });
            continue;
        }

        const h2Match = line.match(/^##\s+(.+)/);
        if (h2Match) {
            const text = plainHeading(h2Match[1]);
            const baseId = slugifyHeading(text);
            const count = (idCounts.get(baseId) ?? 0) + 1;
            idCounts.set(baseId, count);
            const id = count > 1 ? `${baseId}-${count}` : baseId;
            items.push({ id, text, level: 2 });
        }
    }

    return items;
}
