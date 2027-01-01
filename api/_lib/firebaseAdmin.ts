import { createFirestore, type Firestore, type ServiceAccount } from './firestore.js'

let db: Firestore | null = null

/**
 * 서버 전용 Firestore (보안 규칙 우회).
 * 환경변수 FIREBASE_SERVICE_ACCOUNT 에 서비스 계정 JSON 문자열을 넣어야 함.
 */
export function getAdminDb(env: Record<string, string | undefined> = process.env): Firestore | null {
    if (db) return db
    const raw = env.FIREBASE_SERVICE_ACCOUNT
    if (!raw) return null
    try {
        const account = JSON.parse(raw) as ServiceAccount
        // 환경변수에 \n 이 이스케이프된 채로 들어오는 경우 대응
        db = createFirestore({ ...account, private_key: account.private_key.replace(/\\n/g, '\n') })
        return db
    } catch {
        return null
    }
}
