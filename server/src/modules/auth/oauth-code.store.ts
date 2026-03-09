import crypto from 'crypto';

interface OAuthCodePayload {
    userId: string;
}

interface OAuthCodeEntry {
    payload: OAuthCodePayload;
    expiresAt: number;
}

const DEFAULT_TTL_SECONDS = 120;
const codes = new Map<string, OAuthCodeEntry>();

function getTtlMs() {
    const ttl = Number(process.env.OAUTH_CODE_TTL_SECONDS || DEFAULT_TTL_SECONDS);
    const safeTtl = Number.isFinite(ttl) && ttl > 0 ? ttl : DEFAULT_TTL_SECONDS;
    return safeTtl * 1000;
}

function clearExpired() {
    const now = Date.now();
    for (const [code, entry] of codes.entries()) {
        if (entry.expiresAt <= now) {
            codes.delete(code);
        }
    }
}

export function createOAuthCode(payload: OAuthCodePayload) {
    clearExpired();
    const code = crypto.randomBytes(32).toString('hex');
    codes.set(code, {
        payload,
        expiresAt: Date.now() + getTtlMs(),
    });
    return code;
}

export function consumeOAuthCode(code: string): OAuthCodePayload | null {
    clearExpired();
    const entry = codes.get(code);
    if (!entry) {
        return null;
    }

    codes.delete(code);
    if (entry.expiresAt <= Date.now()) {
        return null;
    }

    return entry.payload;
}

// Used by tests.
export function clearOAuthCodes() {
    codes.clear();
}
