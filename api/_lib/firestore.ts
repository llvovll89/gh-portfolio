// firebase-admin 대신 쓰는 최소 Firestore REST 클라이언트.
// firebase-admin 은 gRPC(http2) 기반이라 Cloudflare Workers 에서 돌지 않는다. 댓글 API 가 쓰는 collection/doc/get/batch 만 구현.

export type ServiceAccount = { project_id: string; client_email: string; private_key: string }

const SERVER_TIMESTAMP = Symbol('serverTimestamp')
const DELETE_FIELD = Symbol('deleteField')

export const FieldValue = {
    serverTimestamp: () => SERVER_TIMESTAMP,
    delete: () => DELETE_FIELD,
}

type Data = Record<string, unknown>
type FirestoreValue = { stringValue?: string; integerValue?: string; booleanValue?: boolean; nullValue?: null }

const toValue = (value: unknown): FirestoreValue => {
    if (typeof value === 'string') return { stringValue: value }
    if (typeof value === 'boolean') return { booleanValue: value }
    if (typeof value === 'number' && Number.isInteger(value)) return { integerValue: String(value) }
    if (value === null) return { nullValue: null }
    throw new Error(`지원하지 않는 Firestore 값: ${typeof value}`)
}

const fromValue = (value: FirestoreValue | undefined): unknown => {
    if (!value) return undefined
    if ('stringValue' in value) return value.stringValue
    if ('booleanValue' in value) return value.booleanValue
    if ('integerValue' in value) return Number(value.integerValue)
    return undefined
}

const AUTO_ID_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
const autoId = () => Array.from(crypto.getRandomValues(new Uint8Array(20)), byte => AUTO_ID_CHARS[byte % AUTO_ID_CHARS.length]).join('')

const base64url = (bytes: ArrayBuffer | Uint8Array | string) => {
    const binary = typeof bytes === 'string' ? bytes : String.fromCharCode(...new Uint8Array(bytes))
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function importPrivateKey(pem: string) {
    const body = pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')
    const der = Uint8Array.from(atob(body), char => char.charCodeAt(0))
    return crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign'])
}

/** 서비스 계정 JWT 를 OAuth 액세스 토큰으로 교환. 만료 1분 전까지 재사용 */
function createTokenSource(account: ServiceAccount) {
    let cached: { token: string; expiresAt: number } | null = null
    return async () => {
        if (cached && Date.now() < cached.expiresAt - 60_000) return cached.token
        const now = Math.floor(Date.now() / 1000)
        const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
        const claims = base64url(JSON.stringify({
            iss: account.client_email,
            scope: 'https://www.googleapis.com/auth/datastore',
            aud: 'https://oauth2.googleapis.com/token',
            iat: now,
            exp: now + 3600,
        }))
        const key = await importPrivateKey(account.private_key)
        const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(`${header}.${claims}`))
        const response = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${header}.${claims}.${base64url(signature)}` }),
            signal: AbortSignal.timeout(5000),
        })
        if (!response.ok) throw new Error(`Google OAuth ${response.status}`)
        const { access_token, expires_in } = await response.json() as { access_token: string; expires_in: number }
        cached = { token: access_token, expiresAt: Date.now() + expires_in * 1000 }
        return access_token
    }
}

export type DocumentRef = { id: string; path: string; collection: (name: string) => { doc: (id?: string) => DocumentRef }; get: () => Promise<DocumentSnapshot> }
export type DocumentSnapshot = { exists: boolean; get: (field: string) => unknown }
export type WriteBatch = {
    set: (ref: DocumentRef, data: Data) => void
    update: (ref: DocumentRef, data: Data) => void
    delete: (ref: DocumentRef) => void
    commit: () => Promise<void>
}
export type Firestore = { collection: (name: string) => { doc: (id?: string) => DocumentRef }; batch: () => WriteBatch }

export function createFirestore(account: ServiceAccount): Firestore {
    const token = createTokenSource(account)
    const root = `projects/${account.project_id}/databases/(default)/documents`
    const api = async (path: string, init: RequestInit = {}) => fetch(`https://firestore.googleapis.com/v1/${path}`, {
        ...init,
        headers: { Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(5000),
    })

    const docRef = (path: string): DocumentRef => ({
        id: path.split('/').pop()!,
        path,
        collection: name => ({ doc: id => docRef(`${path}/${name}/${id ?? autoId()}`) }),
        async get() {
            const response = await api(`${root}/${path}`)
            if (response.status === 404) return { exists: false, get: () => undefined }
            if (!response.ok) throw new Error(`Firestore get ${response.status}`)
            const { fields = {} } = await response.json() as { fields?: Record<string, FirestoreValue> }
            return { exists: true, get: field => fromValue(fields[field]) }
        },
    })

    /** 일반 값은 fields, 서버 시각은 updateTransforms, 필드 삭제는 mask 에만 넣는다 */
    const toWrite = (ref: DocumentRef, data: Data, merge: boolean) => {
        const fields: Record<string, FirestoreValue> = {}
        const transforms: { fieldPath: string; setToServerValue: 'REQUEST_TIME' }[] = []
        const mask: string[] = []
        for (const [key, value] of Object.entries(data)) {
            if (value === SERVER_TIMESTAMP) transforms.push({ fieldPath: key, setToServerValue: 'REQUEST_TIME' })
            else {
                mask.push(key)
                if (value !== DELETE_FIELD) fields[key] = toValue(value)
            }
        }
        return {
            update: { name: `${root}/${ref.path}`, fields },
            ...(merge ? { updateMask: { fieldPaths: mask }, currentDocument: { exists: true } } : {}),
            ...(transforms.length ? { updateTransforms: transforms } : {}),
        }
    }

    return {
        collection: name => ({ doc: id => docRef(`${name}/${id ?? autoId()}`) }),
        batch() {
            const writes: unknown[] = []
            return {
                set: (ref, data) => { writes.push(toWrite(ref, data, false)) },
                update: (ref, data) => { writes.push(toWrite(ref, data, true)) },
                delete: ref => { writes.push({ delete: `${root}/${ref.path}` }) },
                async commit() {
                    const response = await api(`${root}:commit`, { method: 'POST', body: JSON.stringify({ writes }) })
                    if (!response.ok) throw new Error(`Firestore commit ${response.status}: ${await response.text()}`)
                },
            }
        },
    }
}
