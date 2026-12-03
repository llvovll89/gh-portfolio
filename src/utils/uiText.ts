/** Stable keys keep literal UI translations separate from article content and identifiers. */
export function uiTextKey(text: string): string {
    let hash = 2166136261;
    for (let index = 0; index < text.length; index++) hash = Math.imul(hash ^ text.charCodeAt(index), 16777619);
    return "ui." + (hash >>> 0).toString(36);
}
