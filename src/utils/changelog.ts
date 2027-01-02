// 사이트 변경 기록 — merge 된 PR 제목(Conventional Commits 형식)을 화면용 항목으로 바꾸는 순수 함수 (테스트 대상)

export const CHANGE_TYPES = ["feat", "fix", "perf", "content", "other"] as const;
export type ChangeType = (typeof CHANGE_TYPES)[number];

export type ChangeEntry = { number: number; url: string; mergedAt: string; type: ChangeType; scope?: string; subject: string };

export type PullRequestLike = { number: number; html_url: string; title: string; merged_at: string | null };

const TITLE = /^(\w+)(?:\(([^)]+)\))?!?:\s*(.+)$/;
const KNOWN: Record<string, ChangeType> = { feat: "feat", fix: "fix", perf: "perf", content: "content" };

/** merge 되지 않은 PR 은 빼고 최신순으로. 형식이 다른 제목은 'other' 로 두고 제목 전체를 보여 줌 */
export function toChangeEntries(pulls: PullRequestLike[]): ChangeEntry[] {
    return pulls
        .filter((pull): pull is PullRequestLike & { merged_at: string } => Boolean(pull.merged_at))
        .map((pull) => {
            const match = TITLE.exec(pull.title.trim());
            const type = (match && KNOWN[match[1].toLowerCase()]) || "other";
            return {
                number: pull.number,
                url: pull.html_url,
                mergedAt: pull.merged_at,
                type,
                scope: match?.[2],
                subject: match ? match[3] : pull.title.trim(),
            };
        })
        .sort((a, b) => b.mergedAt.localeCompare(a.mergedAt));
}

/** 방문자 시간대 기준 'YYYY-MM' — merged_at 은 UTC 라 그대로 자르면 자정 무렵 PR 이 전달로 묶임 */
export const localMonth = (iso: string) => {
    const date = new Date(iso);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
};

/** 월 단위로 묶음 (입력 순서 유지) */
export function groupByMonth(entries: ChangeEntry[], monthOf = localMonth): { month: string; entries: ChangeEntry[] }[] {
    const groups: { month: string; entries: ChangeEntry[] }[] = [];
    for (const entry of entries) {
        const month = monthOf(entry.mergedAt);
        const last = groups[groups.length - 1];
        if (last?.month === month) last.entries.push(entry);
        else groups.push({ month, entries: [entry] });
    }
    return groups;
}
