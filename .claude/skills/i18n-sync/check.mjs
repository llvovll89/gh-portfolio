#!/usr/bin/env node
// 로케일 정합성 검사.
//
// 이 저장소의 구조상 규칙이 두 가지로 갈린다:
//  1) 일반 키(nav/pages/ui/...)  — ko 기준으로 en/ja 가 전부 있어야 한다.
//  2) projectContent.*           — projectData.ts 의 한국어 값이 베이스고 로케일 파일은
//                                  "번역이 필요한 필드만" 덮어쓰는 부분 오버라이드다.
//                                  따라서 키가 없는 것 자체는 정상이며,
//                                  최종 해석값에 한글이 남는 경우만 진짜 버그다.
//
// 사용: node .claude/skills/i18n-sync/check.mjs [--json]
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import ts from 'typescript';

const DIR = 'src/i18n/locales';
const BASE = 'ko';
const TARGETS = ['en', 'ja'];
const HANGUL = /[\uAC00-\uD7A3\u3130-\u318F]/;

const load = (l) => JSON.parse(readFileSync(`${DIR}/${l}.json`, 'utf8'));
const flat = (o, p = '') =>
  Object.entries(o).flatMap(([k, v]) =>
    v && typeof v === 'object' && !Array.isArray(v) ? flat(v, `${p}${k}.`) : [`${p}${k}`]
  );
const at = (o, path) => path.split('.').reduce((a, k) => (a == null ? a : a[k]), o);

// projectData.ts 의 한국어 베이스를 읽는다. 상대 경로 import(사이트 주소 상수 등)도 따라가며 타입만 벗겨 실행
function loadTs(file) {
  const { outputText } = ts.transpileModule(readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  new Function('require', 'exports', outputText)((name) => loadTs(resolve(dirname(file), `${name}.ts`)), exports);
  return exports;
}

// 대표 수치({ value, label })처럼 중첩된 값까지 화면에 나오는 문자열을 모두 모음
const texts = (v) => (v && typeof v === 'object' ? Object.values(v).flatMap(texts) : [String(v)]);

const base = load(BASE);
const baseKeys = flat(base);
const { projects } = loadTs(resolve('src/pages/projects/projectData.ts'));
const projectBase = Object.fromEntries(projects.map((p) => [p.slug, p]));
const report = { baseKeyCount: baseKeys.length, locales: {} };

for (const l of TARGETS) {
  const o = load(l);
  const keys = new Set(flat(o));
  const isProject = (k) => k.startsWith('projectContent.');

  // (1) 일반 키 — 엄격한 정합성
  const missing = baseKeys.filter((k) => !isProject(k) && !keys.has(k));
  const orphan = [...keys].filter((k) => !isProject(k) && !baseKeys.includes(k));

  // (2) projectContent — 최종 해석값에 한글이 남는지
  const leaked = [];
  for (const [slug, proj] of Object.entries(projectBase)) {
    for (const [field, baseVal] of Object.entries(proj)) {
      if (['id', 'slug', 'image', 'previewImage', 'link', 'skills'].includes(field)) continue;
      const value =
        at(o, `projectContent.${slug}.${field}`) ??
        at(base, `projectContent.${slug}.${field}`) ??
        baseVal;
      if (texts(value).some((text) => HANGUL.test(text))) leaked.push(`projectContent.${slug}.${field}`);
    }
  }

  const untranslated = baseKeys.filter((k) => {
    if (isProject(k) || !keys.has(k)) return false;
    const v = at(o, k);
    return typeof v === 'string' && (v.trim() === '' || v === at(base, k));
  });

  report.locales[l] = { missing, orphan, leaked, untranslated };
}

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log(`기준 ${BASE}: ${report.baseKeyCount}개 키 / 프로젝트 ${Object.keys(projectBase).length}개\n`);
  for (const [l, r] of Object.entries(report.locales)) {
    const bad = r.missing.length + r.orphan.length + r.leaked.length;
    console.log(`[${l}] ${bad === 0 ? 'OK' : '문제 ' + bad + '건'}`);
    r.missing.forEach((k) => console.log(`  누락    ${k}`));
    r.orphan.forEach((k) => console.log(`  고아    ${k}  (${BASE}에 없음)`));
    r.leaked.forEach((k) => console.log(`  한글노출 ${k}  (번역 오버라이드 없음)`));
    r.untranslated.forEach((k) => console.log(`  미번역  ${k}`));
    console.log('');
  }
}

const failed = Object.values(report.locales).some(
  (r) => r.missing.length || r.orphan.length || r.leaked.length
);
process.exit(failed ? 1 : 0);
