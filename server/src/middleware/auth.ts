import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import prisma from '../config/database';
import { env } from '../config/env';
import { errorResponse } from '../utils/response';

export interface AuthUser {
    id: string;
    email: string;
    name: string;
    role: 'ADMIN' | 'USER';
    avatar: string | null;
}

export interface AuthSubscription {
    id: string;
    userId: string;
    status: string;
    stripeCustomerId: string | null;
    stripeSubscriptionId: string | null;
    stripePriceId: string | null;
    currentPeriodEnd: Date | null;
    cancelAtPeriodEnd: boolean;
}

// Augment Express types so that Request.user and Request.subscription are typed
declare global {
    namespace Express {
        // eslint-disable-next-line @typescript-eslint/no-empty-interface
        interface User extends AuthUser { }
        interface Request {
            subscription?: AuthSubscription | null;
        }
    }
}

export type AuthRequest = Request;

export async function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
    try {
        // Accept token from Bearer header OR httpOnly cookie (dual-mode)
        const authHeader = req.headers.authorization;
        const token = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : req.cookies?.aliado_token;

        if (!token) {
            res.status(401).json(errorResponse('Token não fornecido'));
            return;
        }

        const decoded = jwt.verify(token, env.JWT_SECRET) as { userId: string };

        const user = await prisma.user.findUnique({
            where: { id: decoded.userId },
            select: { id: true, email: true, name: true, role: true, avatar: true },
        });

        if (!user) {
            res.status(401).json(errorResponse('Usuário não encontrado'));
            return;
        }

        req.user = user;
        next();
    } catch {
        res.status(401).json(errorResponse('Token inválido'));
    }
}

export function adminMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
    if (req.user?.role !== 'ADMIN') {
        res.status(403).json(errorResponse('Acesso negado. Apenas administradores.'));
        return;
    }
    next();
}

/**
 * Middleware ensuring user has an active, valid subscription.
 * ADMINs are always exempt.
 */
export async function subscriptionMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
    if (!req.user) {
        res.status(401).json(errorResponse('Não autenticado'));
        return;
    }

    try {
        let sub = await prisma.subscription.findUnique({
            where: { userId: req.user.id },
        });

        // Exempt ADMIN users
        if (req.user.role === 'ADMIN') {
            req.subscription = sub;
            return next();
        }

        if (sub?.status === 'TRIALING') {
            const now = new Date();
            const isTrialExpired = !sub.currentPeriodEnd || sub.currentPeriodEnd < now;

            if (isTrialExpired) {
                sub = await prisma.subscription.update({
                    where: { userId: req.user.id },
                    data: {
                        status: 'INCOMPLETE',
                        currentPeriodEnd: now,
                    },
                });
            }
        }

        if (!sub || (sub.status !== 'ACTIVE' && sub.status !== 'TRIALING')) {
            res.status(402).json(errorResponse('Assinatura inativa ou inválida. Por favor, regularize o pagamento.', 'PAYMENT_REQUIRED'));
            return;
        }

        req.subscription = sub;
        next();
    } catch (e) {
        res.status(500).json(errorResponse('Erro na validação da assinatura'));
    }
}
