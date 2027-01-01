// Cloudflare Worker 진입점: /api/* 만 기존 Vercel 형식 핸들러(req, res)로 돌리고, 나머지는 정적 자산이 처리한다.
import comments from '../api/comments.js'
import contributions from '../api/contributions.js'
import github from '../api/github.js'
import type { ApiRequest, ApiResponse } from '../api/_lib/request.js'
import { setAssetFetcher } from '../api/_lib/site.js'

type Handler = (req: ApiRequest, res: ApiResponse) => unknown
type Env = { ASSETS: { fetch: (input: Request | string, init?: RequestInit) => Promise<Response> } }

const routes: Record<string, Handler> = {
    '/api/comments': comments,
    '/api/contributions': contributions,
    '/api/github': github,
}

async function runHandler(handler: Handler, request: Request): Promise<Response> {
    const url = new URL(request.url)
    const headers: Record<string, string> = Object.fromEntries(request.headers)
    // X-Forwarded-For 는 클라이언트가 위조할 수 있으므로 Cloudflare 가 붙이는 실제 IP 로 덮어씀 (rate limit 키)
    headers['x-forwarded-for'] = request.headers.get('cf-connecting-ip') ?? 'unknown'

    const query: Record<string, string | string[]> = {}
    for (const key of new Set(url.searchParams.keys())) {
        const values = url.searchParams.getAll(key)
        query[key] = values.length > 1 ? values : values[0]
    }
    // readRequestBody 가 문자열 본문을 JSON 으로 파싱하고, 깨진 JSON 은 null(→ 400) 로 처리한다
    const body = request.method === 'GET' || request.method === 'HEAD' ? undefined : await request.text()

    return new Promise<Response>((resolve, reject) => {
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
        const req = { method: request.method, url: url.pathname + url.search, headers, query, body, socket: {} }
        Promise.resolve(handler(req as unknown as ApiRequest, res as unknown as ApiResponse))
            .then(() => resolve(Response.json({ error: 'no-response' }, { status: 500 })), reject)
    })
}

export default {
    async fetch(request: Request, env: Env): Promise<Response> {
        setAssetFetcher((url, init) => env.ASSETS.fetch(url, init))
        const handler = routes[new URL(request.url).pathname]
        if (!handler) return env.ASSETS.fetch(request)
        try {
            return await runHandler(handler, request)
        } catch (err) {
            console.error('[worker]', err)
            return Response.json({ error: 'server-error' }, { status: 500 })
        }
    },
}
