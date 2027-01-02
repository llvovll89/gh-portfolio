---
name: i18n-sync
description: ko/en/ja 로케일 키를 추가·수정·검증할 때 사용. 번역 키를 새로 넣거나, 특정 로케일만 수정했거나, "다국어 추가", "번역 키", "i18n" 작업을 요청받으면 이 스킬을 먼저 로드한다.
---

# i18n 동기화

## 이 저장소의 구조 (먼저 읽을 것)

키 종류에 따라 규칙이 **다르다.** 하나의 규칙으로 뭉뚱그리면 멀쩡한 걸 "버그"로 오진한다.

| 종류 | 베이스 | 규칙 |
|---|---|---|
| 일반 키 (`nav.*`, `pages.*`, `ui.*` …) | `locales/ko.json` | en/ja 에 **전부** 있어야 한다 |
| `projectContent.*` | `src/pages/projects/projectData.ts` (한국어) | **부분 오버라이드.** 번역이 필요한 필드만 넣는다 |

`useProjects.ts` 가 `{...projectData, ...t("projectContent.<slug>")}` 로 병합하고
`i18n.ts` 의 `fallbackLng: "ko"` 가 받친다. 그래서 `projectContent` 하위 키가 en/ja 에 없는 것은
**정상이다** — 제품명("Hovie", "MealLog")처럼 번역이 불필요한 값은 오버라이드를 두지 않는다.

진짜 버그는 **최종 해석값에 한글이 남는 경우**뿐이다.

## 1. 먼저 현재 상태를 본다

```bash
npm run check:i18n
```

- `누락` / `고아` — 일반 키의 불일치. **고친다.**
- `한글노출` — en/ja 로 해석했는데 한글이 남음. **고친다** (해당 필드에 오버라이드 추가).
- `미번역` — 값이 ko 와 동일. "Blog", "Profile", "한국어"(언어 선택 라벨)처럼 의도된 경우가 많다. **판단해서 넘긴다.**

exit 0 = 통과. `npm run verify` 와 CI 에도 포함돼 있어 누락·고아·한글노출이 있으면 PR 체크가 실패한다.

## 2. 키를 추가할 때

**일반 키** — ko/en/ja 세 파일 모두에 같은 경로로 넣는다. 한 곳만 넣고 끝내지 않는다.

**프로젝트 콘텐츠** — 한국어 원본은 `projectData.ts` 에 넣고,
번역이 필요한 필드만 `locales/{en,ja}.json` 의 `projectContent.<slug>` 에 오버라이드한다.

공통:
- 중첩 구조와 키 순서를 주변 항목에 맞춘다 (알파벳순 아님 — 기존 배치를 따른다).
- 제품명·고유명사는 번역하지 않는다.
- ja 는 존댓말체(です・ます)로 통일한다.

## 3. 마무리

```bash
npm run check:i18n                        # exit 0
npm run build                             # 타입 확인
```

## 키를 지우거나 이름을 바꾸기 전

```bash
grep -rn "키경로" src --include=*.tsx --include=*.ts
```
