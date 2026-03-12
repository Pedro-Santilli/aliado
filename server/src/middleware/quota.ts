import prisma from '../config/database';
import { errorResponse } from '../utils/response';

type QuotaResource = 'ai' | 'whatsapp';

/**
 * Plan-based quota limits (messages per month).
 * Can be extended per priceId for tiered plans.
 */
const QUOTA_LIMITS: Record<string, Record<QuotaResource, number>> = {
    TRIALING: { ai: 50, whatsapp: 50 },
    ACTIVE: { ai: 500, whatsapp: 500 },
};

/**
 * Check quota for a given resource and increment if allowed.
 * Used both by the middleware (for API routes) and by the WhatsApp service.
 *
 * @returns `{ allowed: true }` if under limit, or `{ allowed: false, message }` if exceeded.
 */
export async function checkAndIncrementQuota(
    userId: string,
    resource: QuotaResource,
): Promise<{ allowed: boolean; message?: string }> {
    return prisma.$transaction(async (tx) => {
        const user = await tx.user.findUnique({
            where: { id: userId },
            include: { subscription: true },
        });

        if (!user) return { allowed: false, message: 'Usuário não encontrado' };

        // ADMINs bypass quotas
        if (user.role === 'ADMIN') return { allowed: true };

        const subStatus = user.subscription?.status;
        if (!subStatus || !(subStatus in QUOTA_LIMITS)) {
            return { allowed: false, message: 'Assinatura inativa. Regularize para continuar.' };
        }

        const now = new Date();
        const shouldResetMonth =
            now.getMonth() !== user.quotaResetDate.getMonth() ||
            now.getFullYear() !== user.quotaResetDate.getFullYear();

        if (shouldResetMonth) {
            await tx.user.updateMany({
                where: {
                    id: userId,
                    quotaResetDate: user.quotaResetDate,
                },
                data: {
                    aiMessageCount: 0,
                    whatsappMessageCount: 0,
                    quotaResetDate: now,
                },
            });
        }

        const countField = resource === 'ai' ? 'aiMessageCount' : 'whatsappMessageCount';
        const limit = QUOTA_LIMITS[subStatus][resource];

        const incrementResult = await tx.user.updateMany({
            where: {
                id: userId,
                [countField]: { lt: limit },
            } as any,
            data: {
                [countField]: { increment: 1 },
            } as any,
        });

        if (incrementResult.count === 0) {
            return {
                allowed: false,
                message: `Limite mensal de ${limit} mensagens ${resource === 'ai' ? 'de IA' : 'do WhatsApp'} atingido. Seu plano renova no próximo mês.`,
            };
        }

        return { allowed: true };
    });
}

/**
 * Express middleware factory for quota enforcement.
 * Apply AFTER authMiddleware and subscriptionMiddleware.
 */
export function quotaMiddleware(resource: QuotaResource) {
    return async (req: Express.Request, res: any, next: any) => {
        const userId = (req as any).user?.id;
        if (!userId) {
            return res.status(401).json(errorResponse('Não autenticado'));
        }

        const result = await checkAndIncrementQuota(userId, resource);
        if (!result.allowed) {
            return res.status(429).json(errorResponse(result.message || 'Limite atingido'));
        }

        next();
    };
}
