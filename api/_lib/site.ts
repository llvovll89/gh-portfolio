export const FALLBACK_SITE = 'https://gh-portfolio.kimgeonho.workers.dev'

// Host 헤더는 위조될 수 있으므로 사이트 출처는 환경변수로만 결정
export const siteOrigin = (env: Record<string, string | undefined> = process.env) => env.SITE_URL ?? FALLBACK_SITE

type Fetcher = (url: string, init?: RequestInit) => Promise<Response>

// Worker 는 자기 workers.dev 주소로 fetch 할 수 없어(error 1042) ASSETS 바인딩을 주입받아 정적 파일을 읽는다
let fetchAsset: Fetcher = (url, init) => fetch(url, init)
export const setAssetFetcher = (fetcher: Fetcher) => { fetchAsset = fetcher }

/** 배포된 사이트의 정적 파일을 가져옴 */
export async function fetchSiteFile(path: string, origin = siteOrigin()): Promise<string> {
    // 느린 응답이 함수 실행 시간을 잡아먹지 않도록 5초 제한
    const response = await fetchAsset(`${origin}${path}`, { signal: AbortSignal.timeout(5000) })
    if (!response.ok) throw new Error(`${path} ${response.status}`)
    return response.text()
}
