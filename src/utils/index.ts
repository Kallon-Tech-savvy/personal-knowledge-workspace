/**
 * Generates a fast, cryptographically secure unique ID.
 * Falls back to Math.random if crypto is unavailable (e.g. older browsers/HTTP).
 */
export function generateId(): string {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    // Fallback for environments without crypto.randomUUID
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

/**
 * Utility for conditionally joining class names.
 */
export function cx(...args: (string | undefined | null | false)[]): string {
    return args.filter(Boolean).join(' ');
}
