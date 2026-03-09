import { Router, Request, Response } from 'express';
import passport from '../../config/passport';
import { authService } from './auth.service';
import { registerSchema, loginSchema, exchangeCodeSchema } from './auth.schema';
import { validate } from '../../middleware/validate';
import { authMiddleware, AuthRequest } from '../../middleware/auth';
import { asyncHandler } from '../../middleware/asyncHandler';
import { successResponse } from '../../utils/response';
import { env } from '../../config/env';
import { createOAuthCode } from './oauth-code.store';
import { authLimiter } from '../../middleware/rateLimit';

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
router.post('/logout', (_req: Request, res: Response) => {
    res.clearCookie('aliado_token', { path: '/' });
    res.json(successResponse(null, 'Logout realizado com sucesso'));
});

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
            const code = createOAuthCode({ userId: result.user.id });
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
router.get('/me', authMiddleware, (req: AuthRequest, res: Response) => {
    res.json(successResponse(req.user));
});

export default router;

