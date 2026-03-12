import { Router, Request, Response } from 'express';
import passport from '../../config/passport';
import { authService } from './auth.service';
import { registerSchema, loginSchema, exchangeCodeSchema } from './auth.schema';
import { validate } from '../../middleware/validate';
import { authMiddleware, AuthRequest } from '../../middleware/auth';
import { asyncHandler } from '../../middleware/asyncHandler';
import { errorResponse, successResponse } from '../../utils/response';
import { env } from '../../config/env';
import { createOAuthCode } from './oauth-code.store';
import { authLimiter } from '../../middleware/rateLimit';
import { cacheService } from '../../modules/cache/cache.service';
import { cacheKeys } from '../../config/cache';
import { CACHE_TTL } from '../../modules/cache/cache.service';
import { log } from '../../utils/logger';
import prisma from '../../config/database';

const router = Router();

/**
 * Set JWT as httpOnly cookie on the response.
 */
function setAuthCookie(res: Response, token: string) {
    res.cookie('aliado_token', token, {
        httpOnly: true,
        secure: env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        path: '/',
    });
}

// POST /api/auth/register
router.post(
    '/register',
    authLimiter,
    validate(registerSchema),
    asyncHandler(async (req: Request, res: Response) => {
        const result = await authService.register(req.body);
        setAuthCookie(res, result.token);
        res.status(201).json(successResponse(result, 'Conta criada com sucesso'));
    })
);

// POST /api/auth/login
router.post(
    '/login',
    authLimiter,
    validate(loginSchema),
    asyncHandler(async (req: Request, res: Response) => {
        const result = await authService.login(req.body.email, req.body.password);
        setAuthCookie(res, result.token);
        res.json(successResponse(result, 'Login realizado com sucesso'));
    })
);

// POST /api/auth/exchange
router.post(
    '/exchange',
    validate(exchangeCodeSchema),
    asyncHandler(async (req: Request, res: Response) => {
        const result = await authService.exchangeOAuthCode(req.body.code);
        setAuthCookie(res, result.token);
        res.json(successResponse(result));
    })
);

// POST /api/auth/logout
router.post('/logout', authMiddleware, asyncHandler(async (req: AuthRequest, res: Response) => {
    if (req.user) {
        const userId = req.user.id;

        // Clear user cache on logout
        if (cacheService.isReady() && env.REDIS_CACHE_ENABLED === 'true') {
            await cacheService.invalidateUserCache(userId);
            log.debug(`Cleared cache for user on logout: ${userId}`, {
                endpoint: '/api/auth/logout',
                method: 'POST',
                userId,
            });
        }
    }

    res.clearCookie('aliado_token', { path: '/' });
    res.json(successResponse(null, 'Logout realizado com sucesso'));
}));

// GET /api/auth/google
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

// GET /api/auth/google/callback
router.get(
    '/google/callback',
    passport.authenticate('google', { session: false, failureRedirect: `${env.CLIENT_URL}/login?error=google_failed` }),
    asyncHandler(async (req: Request, res: Response) => {
        try {
            const googleUser = req.user as {
                id: string;
                email: string;
                name: string;
                role: 'ADMIN' | 'USER';
                avatar: string | null;
            };
            const result = await authService.googleLogin(googleUser);
            setAuthCookie(res, result.token);
            const code = await createOAuthCode({ userId: result.user.id });
            res.redirect(`${env.CLIENT_URL}/auth/callback?code=${encodeURIComponent(code)}`);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : 'Falha na autenticação do Google';
            res.redirect(
                `${env.CLIENT_URL}/login?error=${encodeURIComponent(message)}`
            );
        }
    })
);

// GET /api/auth/me
router.get('/me', authMiddleware, asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
        return res.status(401).json(errorResponse('Usuário não autenticado'));
    }

    const userId = req.user.id;
    const cacheKey = cacheKeys.userProfile(userId);

    // Try to get from cache first
    if (cacheService.isReady() && env.REDIS_CACHE_ENABLED === 'true') {
        const cached = await cacheService.get(cacheKey);
        if (cached) {
            log.debug(`Cache hit for user profile: ${userId}`, {
                endpoint: '/api/auth/me',
                method: 'GET',
                userId,
            });
            res.setHeader('X-Cache', 'HIT');
            return res.json(successResponse(cached));
        }
    }

    const freshUser = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            id: true,
            email: true,
            name: true,
            role: true,
            avatar: true,
            subscription: {
                select: {
                    id: true,
                    userId: true,
                    status: true,
                    stripeCustomerId: true,
                    stripeSubscriptionId: true,
                    stripePriceId: true,
                    currentPeriodEnd: true,
                    cancelAtPeriodEnd: true,
                },
            },
        },
    });

    if (!freshUser) {
        return res.status(401).json(errorResponse('Usuário não autenticado'));
    }

    const payload = {
        user: {
            id: freshUser.id,
            email: freshUser.email,
            name: freshUser.name,
            role: freshUser.role,
            avatar: freshUser.avatar,
        },
        subscription: freshUser.subscription,
    };

    // Cache miss - return fresh data
    log.debug(`Cache miss for user profile: ${userId}`, {
        endpoint: '/api/auth/me',
        method: 'GET',
        userId,
    });

    // Cache the user data
    if (cacheService.isReady() && env.REDIS_CACHE_ENABLED === 'true') {
        await cacheService.set(cacheKey, payload, CACHE_TTL.USERS);
    }

    res.setHeader('X-Cache', 'MISS');
    res.json(successResponse(payload));
}));

export default router;
