import rateLimit, { ipKeyGenerator } from 'express-rate-limit';

// IP whitelist for admin access
const ADMIN_IPS = process.env.ADMIN_IPS?.split(',') || [];

/**
 * Check if IP is whitelisted (for admins)
 */
function isWhitelisted(ip: string | undefined): boolean {
    if (!ip) return false;
    return ADMIN_IPS.includes(ip);
}

/**
 * Global rate limiter: 100 requests per minute per IP.
 * Applied to all routes.
 */
export const globalLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 100,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: (req) => isWhitelisted(req.ip), // Skip rate limiting for admin IPs
    message: 'Muitas requisições. Tente novamente em breve.',
});

/**
 * Auth rate limiter: 10 requests per minute per IP.
 * Applied to login, register, and other auth-sensitive routes.
 */
export const authLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 10,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: (req) => isWhitelisted(req.ip), // Skip rate limiting for admin IPs
    message: 'Muitas tentativas de autenticação. Aguarde 1 minuto.',
});

/**
 * API rate limiter: 200 requests per minute for authenticated users.
 * Higher limit for regular API usage.
 */
export const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 200,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: (req) => isWhitelisted(req.ip), // Skip rate limiting for admin IPs
    keyGenerator: (req) => (req as any).user?.id || ipKeyGenerator(req.ip || 'unknown'),
    message: 'Limite de API atingido. Aguarde 1 minuto.',
});

/**
 * Heavy operation rate limiter: 20 requests per minute.
 * For resource-intensive operations like reports, AI processing.
 */
export const heavyLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 20,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: (req) => isWhitelisted(req.ip), // Skip rate limiting for admin IPs
    keyGenerator: (req) => (req as any).user?.id || ipKeyGenerator(req.ip || 'unknown'),
    message: 'Limite de operações pesadas atingido. Aguarde 1 minuto.',
});

/**
 * AI/Messages rate limiter: 30 requests per minute per user.
 * Uses user ID as key when available, falls back to IP.
 */
export const aiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    keyGenerator: (req) => (req as any).user?.id || ipKeyGenerator(req.ip || 'unknown'),
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    validate: false, // Don't count for whitelisted IPs
    skip: (req) => isWhitelisted(req.ip),
    message: 'Limite de mensagens atingido. Aguarde 1 minuto.',
});

/**
 * WhatsApp rate limiter: 50 messages per hour per user.
 * More restrictive due to WhatsApp limitations.
 */
export const whatsappLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 50,
    keyGenerator: (req) => (req as any).user?.id || ipKeyGenerator(req.ip || 'unknown'),
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    validate: false,
    skip: (req) => isWhitelisted(req.ip),
    message: 'Limite de WhatsApp atingido. Aguarde 1 hora.',
});

/**
 * Create custom rate limiter with specific configuration
 */
export function createCustomLimiter(config: {
    windowMs: number;
    max: number;
    skipWhitelist?: boolean;
    message?: string;
}) {
    return rateLimit({
        windowMs: config.windowMs,
        max: config.max,
        standardHeaders: 'draft-7',
        legacyHeaders: false,
        skip: config.skipWhitelist ? (req) => isWhitelisted(req.ip) : undefined,
        keyGenerator: (req) => (req as any).user?.id || ipKeyGenerator(req.ip || 'unknown'),
        message: config.message || 'Limite de requisições atingido.',
    });
}
