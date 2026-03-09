import rateLimit from 'express-rate-limit';

/**
 * Global rate limiter: 100 requests per minute per IP.
 * Applied to all routes.
 */
export const globalLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 100,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { success: false, error: 'Muitas requisições. Tente novamente em breve.' },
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
    message: { success: false, error: 'Muitas tentativas de autenticação. Aguarde 1 minuto.' },
});

/**
 * AI/Messages rate limiter: 30 requests per minute per user.
 * Uses user ID as key when available, falls back to IP.
 */
export const aiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    keyGenerator: (req) => (req as any).user?.id || req.ip || 'unknown',
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    validate: false,
    message: { success: false, error: 'Limite de mensagens atingido. Aguarde 1 minuto.' },
});
