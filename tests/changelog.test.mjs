import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import assert from "node:assert/strict";
import ts from "typescript";

function loadTypeScript(file) {
    const source = ts.transpileModule(readFileSync(resolve(file), "utf8"), {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    const exports = {};
    new Function("exports", "require", source)(exports, () => ({}));
    return exports;
}

const { toChangeEntries, groupByMonth } = loadTypeScript("src/utils/changelog.ts");
const pull = (number, title, merged_at) => ({ number, title, merged_at, html_url: `https://github.com/o/r/pull/${number}` });

test("changelog keeps only merged PRs, newest first, and parses conventional titles", () => {
    const entries = toChangeEntries([
        pull(1, "feat(header): 사이드바 다시 여는 버튼 추가", "2026-12-01T10:00:00Z"),
        pull(2, "closed without merge", null),
        pull(3, "perf(loading): 모바일 첫 화면 개선", "2026-12-20T10:00:00Z"),
        pull(4, "Polish portfolio UI", "2026-10-01T10:00:00Z"),
        pull(5, "chore!: 의존성 정리", "2026-11-01T10:00:00Z"),
    ]);
    assert.deepEqual(entries.map((e) => e.number), [3, 1, 5, 4]);
    assert.deepEqual({ type: entries[1].type, scope: entries[1].scope, subject: entries[1].subject }, { type: "feat", scope: "header", subject: "사이드바 다시 여는 버튼 추가" });
    assert.equal(entries[2].type, "other");
    assert.equal(entries[2].subject, "의존성 정리");
    assert.deepEqual({ type: entries[3].type, subject: entries[3].subject }, { type: "other", subject: "Polish portfolio UI" });
});

test("changelog groups consecutive entries by month", () => {
    const entries = toChangeEntries([
        pull(1, "fix: a", "2026-12-28T00:00:00Z"),
        pull(2, "fix: b", "2026-12-02T00:00:00Z"),
        pull(3, "fix: c", "2026-11-30T00:00:00Z"),
    ]);
    const groups = groupByMonth(entries, (iso) => iso.slice(0, 7));
    assert.deepEqual(groups.map((g) => [g.month, g.entries.length]), [["2026-12", 2], ["2026-11", 1]]);
});

