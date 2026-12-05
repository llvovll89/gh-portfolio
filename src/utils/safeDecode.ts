/** decodeURIComponent 가 리터럴 '%' 등으로 throw 하는 경우 원문을 그대로 돌려줌 */
export function safeDecode(value: string): string {
    try {
        return decodeURIComponent(value);
    } catch {
        return value;
    }
}

/** 동적 라우트 경로의 마지막 세그먼트를 탭·브레드크럼 표시용 이름으로 — 블로그 슬러그의 날짜 접두어는 길기만 해서 뺌 */
export function pathFileName(pathname: string): string {
    return safeDecode(pathname.split("/").pop() ?? "").replace(/^\d{4}-\d{2}-\d{2}-/, "");
}
