import { useEffect, useState } from "react";
import { loadAllPosts, loadSearchPosts, type BlogPost } from "../utils/loadAllPosts";
import { searchPostBodies } from "../utils/pagefindSearch";
import { mergeSearchResults } from "../utils/searchRanking";

type SearchState =
    | { query: string; posts: BlogPost[]; ranked: true }
    | { query: string; posts: BlogPost[]; ranked: false }
    | { query: string; error: true };

/**
 * 검색어가 생기면 본문 색인(Pagefind)에서 필요한 조각만 받아 메타데이터 일치와 합친 순위 목록을 돌려줌 (ranked).
 * 색인을 못 불러오면 예전처럼 전체 본문을 받아 Fuse 로 찾도록 원문 목록을 돌려줌 (ranked: false)
 */
export function useBlogSearch(query: string) {
    const [state, setState] = useState<SearchState | null>(null);
    const [attempt, setAttempt] = useState(0);
    const trimmed = query.trim();

    useEffect(() => {
        if (!trimmed) return;
        let active = true;
        searchPostBodies(trimmed)
            .then(hits => ({ query: trimmed, posts: mergeSearchResults(loadAllPosts(), trimmed, hits), ranked: true as const }))
            .catch(() => loadSearchPosts().then(posts => ({ query: trimmed, posts, ranked: false as const })))
            .then(
                next => { if (active) setState(next); },
                () => { if (active) setState({ query: trimmed, error: true }); },
            );
        return () => { active = false; };
    }, [trimmed, attempt]);

    // 새 검색어 결과가 오기 전(수십 ms)에는 직전 결과를 유지해 입력할 때마다 목록이 스켈레톤으로 깜빡이지 않게 함
    const current = trimmed && state ? state : null;
    const results = current && !("error" in current) ? current : null;
    return {
        posts: results ? results.posts : loadAllPosts(),
        /** true 면 이미 검색어로 걸러지고 정렬된 목록 — 다시 Fuse 로 검색하지 않음 */
        ranked: !!results?.ranked,
        loading: !!trimmed && !current,
        error: !!current && "error" in current && current.query === trimmed,
        retry: () => { setState(null); setAttempt(value => value + 1); },
    };
}
