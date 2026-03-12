import crypto from 'crypto';
import { cacheService } from '../cache/cache.service';
import { env } from '../../config/env';

interface OAuthCodePayload {
    userId: string;
}

interface OAuthCodeEntry {
    payload: OAuthCodePayload;
    expiresAt: number;
}

const DEFAULT_TTL_SECONDS = 120;
const codes = new Map<string, OAuthCodeEntry>();
const OAUTH_CACHE_PREFIX = 'oauth:code:';

function getTtlSeconds() {
    const ttl = Number(env.OAUTH_CODE_TTL_SECONDS || DEFAULT_TTL_SECONDS);
    return Number.isFinite(ttl) && ttl > 0 ? ttl : DEFAULT_TTL_SECONDS;
}

function getTtlMs() {
    return getTtlSeconds() * 1000;
}

function getRedisKey(code: string) {
    return `${OAUTH_CACHE_PREFIX}${code}`;
}

function shouldUseMemoryFallback() {
    return !cacheService.isReady() && env.NODE_ENV !== 'production';
}

function assertStoreAvailability() {
    if (cacheService.isReady() || shouldUseMemoryFallback()) {
        return;
    }

    throw new Error('Redis indisponível para armazenamento de códigos OAuth em produção');
}

function clearExpired() {
    const now = Date.now();
    for (const [code, entry] of codes.entries()) {
        if (entry.expiresAt <= now) {
            codes.delete(code);
        }
    }
}

export async function createOAuthCode(payload: OAuthCodePayload): Promise<string> {
    assertStoreAvailability();

    const code = crypto.randomBytes(32).toString('hex');
    const ttlSeconds = getTtlSeconds();

    if (cacheService.isReady()) {
        const saved = await cacheService.set(getRedisKey(code), payload, ttlSeconds);
        if (!saved) {
            throw new Error('Falha ao armazenar código OAuth no Redis');
        }
        return code;
    }

    clearExpired();
    codes.set(code, { payload, expiresAt: Date.now() + getTtlMs() });
    return code;
}

export async function consumeOAuthCode(code: string): Promise<OAuthCodePayload | null> {
    assertStoreAvailability();

    if (cacheService.isReady()) {
        return cacheService.take<OAuthCodePayload>(getRedisKey(code));
    }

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
export async function clearOAuthCodes() {
    codes.clear();
    if (cacheService.isReady()) {
        await cacheService.deletePattern(`${OAUTH_CACHE_PREFIX}*`);
    }
}
