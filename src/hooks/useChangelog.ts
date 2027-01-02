import { useEffect, useState } from "react";
import { GITHUB_OWNER, githubFetch } from "../http/api";
import { toChangeEntries, type ChangeEntry, type PullRequestLike } from "../utils/changelog";

const REPO = "gh-portfolio";
export const REPO_PULLS_URL = `https://github.com/${GITHUB_OWNER || "llvovll89"}/${REPO}/pulls?q=is%3Apr+is%3Amerged`;

type ChangelogState = { entries: ChangeEntry[]; status: "loading" | "ready" | "error" };

// /now 와 /changelog 가 같은 목록을 쓰므로 한 번만 받아 공유 (실패하면 다음 방문 때 다시 시도)
let request: Promise<ChangeEntry[]> | null = null;

function loadChangelog() {
    request ??= githubFetch(`/repos/${GITHUB_OWNER || "llvovll89"}/${REPO}/pulls`, { state: "closed", per_page: "100" })
        .then((data) => toChangeEntries(data as PullRequestLike[]))
        .catch((err: unknown) => {
            request = null;
            throw err;
        });
    return request;
}

/** 이 사이트 저장소에 merge 된 최근 PR 100개 */
export function useChangelog(): ChangelogState {
    const [state, setState] = useState<ChangelogState>({ entries: [], status: "loading" });
    useEffect(() => {
        let active = true;
        loadChangelog().then(
            (entries) => active && setState({ entries, status: "ready" }),
            () => active && setState({ entries: [], status: "error" }),
        );
        return () => {
            active = false;
        };
    }, []);
    return state;
}
