---
title: Vercel에서 Cloudflare Workers로 이전하며 만난 문제 7가지
date: 2027-01-03
summary: 정적 사이트와 작은 API로 된 포트폴리오를 Vercel에서 Cloudflare Workers로 옮겼다. 화면은 떴지만 API, 404, 보안 헤더, Firestore, PR 미리보기가 차례로 말썽이었다. 각 문제의 원인과 실제로 쓴 코드를 정리한다.
tags: [Cloudflare, Cloudflare Workers, Vercel, 배포, 서버리스, Firebase]
category: DevOps
project: kimgeonho-dev
---

이 블로그가 올라간 포트폴리오 사이트는 원래 Vercel에서 돌아갔다. 그런데 사용 한도에 걸려 배포가 막혔고, Cloudflare Workers로 옮기게 됐다. 정적 파일을 올리니 화면은 떴다. 하지만 댓글과 GitHub 활동은 동작하지 않았고, 없는 주소와 보안 헤더에도 문제가 있었다.

> 목표: Vercel에 있던 "정적 사이트 + 서버리스 함수" 프로젝트를 Cloudflare Workers로 옮길 때 무엇이 달라지는지 알고, 같은 문제를 미리 피한다.

## 목차

1. [옮기기 전 구성](#1-옮기기-전-구성)
2. [API 주소가 HTML을 돌려준다](#2-api-주소가-html을-돌려준다)
3. [Vercel 함수를 고치지 않고 그대로 쓰기](#3-vercel-함수를-고치지-않고-그대로-쓰기)
4. [없는 주소가 200으로 응답한다](#4-없는-주소가-200으로-응답한다)
5. [firebase-admin이 돌지 않는다](#5-firebase-admin이-돌지-않는다)
6. [보안 헤더가 사라진다](#6-보안-헤더가-사라진다)
7. [Worker가 자기 사이트를 부르지 못한다](#7-worker가-자기-사이트를-부르지-못한다)
8. [PR 미리보기 배포가 실패한다](#8-pr-미리보기-배포가-실패한다)
9. [이전 체크리스트](#9-이전-체크리스트)

---

## 1. 옮기기 전 구성

React와 Vite로 만든 정적 사이트이고, 글과 프로젝트 페이지는 빌드할 때 HTML로 미리 만들어 둔다. 서버 코드는 `api/` 폴더의 함수 세 개뿐이다.

| 경로 | 하는 일 |
|---|---|
| `/api/comments` | 블로그 댓글 작성·수정·삭제 (Firestore) |
| `/api/github` | GitHub API 프록시 (토큰을 브라우저에 노출하지 않기 위함) |
| `/api/contributions` | GitHub 잔디 데이터 |

헤더와 주소 규칙은 `vercel.json`에 있었다. Cloudflare에서는 이 역할이 세 곳으로 나뉜다.

| Vercel | Cloudflare Workers |
|---|---|
| `api/*.ts` 함수 | `worker/index.ts` 진입점 하나 |
| `vercel.json`의 `headers` | `public/_headers` |
| `vercel.json`의 `cleanUrls` | `wrangler.jsonc`의 `assets` 설정 |

## 2. API 주소가 HTML을 돌려준다

처음 배포하고 `/api/github`를 열었더니 JSON이 아니라 HTML이 나왔다. Vercel은 `api/` 폴더에 파일을 두면 알아서 함수로 만들어 주지만, Cloudflare는 그런 규칙이 없다. 정적 파일만 올렸으니 API 요청도 정적 파일 쪽에서 처리된 것이다.

Worker 진입점을 만들고, `/api/*` 요청만 Worker가 먼저 받게 설정했다.

```jsonc
// wrangler.jsonc
{
  "name": "gh-portfolio",
  "main": "worker/index.ts",
  "compatibility_date": "2026-12-01",
  "compatibility_flags": ["nodejs_compat"],
  "assets": {
    "directory": "./dist",
    "binding": "ASSETS",
    "run_worker_first": ["/api/*"]
  }
}
```

`run_worker_first`를 `true`로 두면 모든 요청이 Worker를 거친다. 정적 파일 요청은 [무료이고 횟수 제한도 없지만](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) Worker가 실행되는 요청은 사용량으로 잡힌다. 그래서 필요한 경로만 배열로 적는 편이 낫다.

## 3. Vercel 함수를 고치지 않고 그대로 쓰기

Vercel 함수는 Node 방식으로 `(req, res)`를 받고, Worker는 웹 표준 `Request`를 받아 `Response`를 돌려준다. 함수를 모두 다시 쓰는 대신, 둘 사이를 이어 주는 얇은 변환 함수를 만들었다. 아래는 핵심만 줄인 코드다.

```ts
async function runHandler(handler: Handler, request: Request): Promise<Response> {
    const url = new URL(request.url)
    const headers: Record<string, string> = Object.fromEntries(request.headers)
    headers['x-forwarded-for'] = request.headers.get('cf-connecting-ip') ?? 'unknown'

    const query = Object.fromEntries(url.searchParams)
    const body = request.method === 'GET' ? undefined : await request.text()

    return new Promise((resolve, reject) => {
        let status = 200
        const responseHeaders = new Headers()
        const res = {
            status(code: number) { status = code; return res },
            setHeader(name: string, value: string) { responseHeaders.set(name, value); return res },
            json(data: unknown) {
                responseHeaders.set('Content-Type', 'application/json')
                resolve(new Response(JSON.stringify(data), { status, headers: responseHeaders }))
            },
        }
        const req = { method: request.method, url: url.pathname + url.search, headers, query, body }
        Promise.resolve(handler(req, res)).catch(reject)
    })
}
```

실제로 쓰는 `status`, `setHeader`, `json`만 구현했다. 기존 함수와 테스트를 건드리지 않아도 되니, 문제가 생겨도 변환 부분만 의심하면 된다.

여기서 중요한 줄은 `x-forwarded-for`다. 댓글 API는 IP마다 요청 횟수를 제한하는데, 이 헤더에는 클라이언트가 보낸 값이 섞일 수 있다. 그대로 믿으면 헤더를 바꿔 가며 제한을 피할 수 있다. Cloudflare도 접속자 IP는 [`CF-Connecting-IP`로 확인하라고 권한다](https://developers.cloudflare.com/fundamentals/reference/http-headers/).

## 4. 없는 주소가 200으로 응답한다

없는 주소를 열면 화면은 404처럼 보이는데 상태 코드는 200이었다. 이런 응답을 soft 404라고 한다. 검색 엔진이 없는 페이지를 정상 페이지로 오해할 수 있다.

반대로 있는 주소에서는 불필요한 이동이 생겼다. `/projects/hovie`를 열면 `/projects/hovie/`로 307 리다이렉트됐다. 끝에 슬래시를 붙이는 것이 [기본값](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/)이기 때문이다. 사이트맵과 canonical 주소는 슬래시가 없는 형태라서 서로 어긋났다.

둘 다 설정 한 줄씩이면 해결된다.

```jsonc
"assets": {
  "not_found_handling": "404-page",        // dist/404.html 을 404 상태로 응답
  "html_handling": "drop-trailing-slash"   // 슬래시 없는 주소를 기준으로 사용
}
```

모든 페이지를 HTML로 만들어 두는 사이트라면 `404-page`가 맞다. 화면 전환을 전부 브라우저에서 처리하는 SPA라면, 없는 주소에도 `index.html`을 주는 `single-page-application`을 쓴다. 이 경우 상태 코드는 200이다.

## 5. firebase-admin이 돌지 않는다

코드를 가장 많이 새로 쓴 부분이다. 댓글 API는 `firebase-admin`으로 Firestore에 접근했는데, 이 라이브러리의 Firestore 클라이언트는 gRPC로 통신해서 Workers에서 동작하지 않았다.

Firestore는 REST API도 제공한다. 댓글 기능이 쓰는 것은 문서 읽기와 여러 문서를 한 번에 쓰는 batch뿐이라, 필요한 만큼만 직접 구현했다. 먼저 서비스 계정 키로 JWT를 만들고 Google의 액세스 토큰으로 바꾼다.

```ts
const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(`${header}.${claims}`),
)
const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: `${header}.${claims}.${base64url(signature)}`,
    }),
})
```

서명은 Workers에 들어 있는 WebCrypto로 처리되므로 추가 패키지가 필요 없다. 받은 토큰은 만료 1분 전까지 재사용한다.

기존 코드가 쓰던 `collection().doc().get()`과 `batch()` 모양을 그대로 맞춰서, 댓글 API 파일은 import 한 줄만 바꿨다. 새로 만든 클라이언트는 약 140줄이다.

모든 프로젝트에 맞는 방법은 아니다. 실시간 구독이나 복잡한 쿼리까지 쓴다면 직접 구현할 양이 크게 늘어난다. 그럴 때는 서버 코드만 Node 환경에 남겨 두는 편이 나을 수 있다.

## 6. 보안 헤더가 사라진다

`vercel.json`은 Cloudflare가 읽지 않는다. 그래서 CSP와 HSTS 같은 보안 헤더가 모두 빠진 채로 배포돼 있었다. 화면에는 아무 표시가 나지 않아서, 응답 헤더를 직접 확인하지 않으면 모르고 지나가기 쉽다.

`public/_headers` 파일로 옮겼다.

```text
/*
  X-Content-Type-Options: nosniff
  Strict-Transport-Security: max-age=63072000; includeSubDomains
  Content-Security-Policy: default-src 'self'; ...

/static/*
  Cache-Control: public, max-age=31536000, immutable
```

한 가지 주의할 점이 있다. `_headers`는 정적 파일에만 적용되고 [Worker 코드가 만든 응답에는 적용되지 않는다](https://developers.cloudflare.com/workers/static-assets/headers/). API 응답에도 헤더가 필요하면 코드에서 직접 넣어야 한다.

이런 실수를 다시 하지 않도록, 빌드 결과에 CSP가 들어 있는지 확인하는 검사를 CI에 추가했다.

## 7. Worker가 자기 사이트를 부르지 못한다

댓글 API는 글 주소가 실제로 있는지 확인하려고 배포된 사이트의 `sitemap.xml`을 읽는다. Vercel에서는 자기 주소로 `fetch`하면 됐지만, Worker가 자신의 `workers.dev` 주소를 부르면 1042 오류가 난다.

인터넷으로 나갔다 들어올 필요 없이, 설정에서 이름 붙인 `ASSETS`로 정적 파일을 바로 읽으면 된다.

```ts
export default {
    async fetch(request: Request, env: Env) {
        // 사이트 파일을 읽는 함수에 fetch 대신 ASSETS 를 넘김
        setAssetFetcher((url, init) => env.ASSETS.fetch(url, init))
        // ...
    },
}
```

## 8. PR 미리보기 배포가 실패한다

`main` 배포는 되는데 PR 브랜치에서만 배포가 실패했다. 빌드는 성공하고 마지막 단계에서 이런 오류가 났다.

```text
✘ [ERROR] Your Wrangler configuration is missing a `previews` block.
```

브랜치에서는 배포 명령으로 `wrangler preview`가 실행되고, 이 명령은 미리보기용 설정을 따로 요구한다. `wrangler.jsonc`에 `previews`를 추가해 해결했다.

```jsonc
"previews": {
  "vars": { "GITHUB_OWNER": "llvovll89" }
}
```

미리보기에서 쓸 값을 따로 적게 되어 있으니, 운영 DB 주소 같은 값을 그대로 복사하지 않도록 주의한다. 여기 넣은 것은 공개된 GitHub 계정 이름뿐이다.

또 하나, Vite의 `VITE_*` 값은 실행할 때가 아니라 **빌드할 때** 들어간다. Worker의 환경 변수가 아니라 빌드 변수로 등록해야 하고, 등록한 뒤에는 다시 빌드해야 반영된다.

## 9. 이전 체크리스트

화면이 뜬다고 이전이 끝난 것은 아니었다. 배포한 뒤 이 순서로 확인하면 된다.

```bash
# 1. API 가 JSON 을 돌려주는가
curl -i https://example.workers.dev/api/github

# 2. 없는 주소가 404 인가
curl -s -o /dev/null -w '%{http_code}\n' https://example.workers.dev/nope

# 3. 슬래시 없는 주소가 리다이렉트 없이 200 인가
curl -s -o /dev/null -w '%{http_code}\n' https://example.workers.dev/projects/hovie

# 4. 보안 헤더가 있는가
curl -sI https://example.workers.dev/ | grep -i -E 'content-security|strict-transport'
```

- [ ] `api/` 폴더의 함수를 Worker 진입점에 연결했는가
- [ ] 요청 제한에 쓰는 IP를 `CF-Connecting-IP`에서 가져오는가
- [ ] `vercel.json`의 헤더를 `_headers`로 옮겼는가
- [ ] 서버에서 쓰는 라이브러리가 Workers에서 동작하는가
- [ ] 비밀 값은 secrets에, `VITE_*` 값은 빌드 변수에 등록했는가
- [ ] canonical, 사이트맵, 공유 이미지의 사이트 주소를 바꿨는가
- [ ] PR 브랜치도 배포되는가

이번에 배운 것은 **플랫폼이 대신 해 주던 일은 옮기기 전까지 눈에 띄지 않는다**는 점이다. `api/` 폴더를 함수로 만들어 주는 것도, 끝의 슬래시를 정리해 주는 것도 Vercel의 규칙이었다. 다음에 플랫폼을 옮긴다면 코드보다 먼저 "지금 플랫폼이 말없이 해 주는 일"부터 목록으로 적을 것이다.
