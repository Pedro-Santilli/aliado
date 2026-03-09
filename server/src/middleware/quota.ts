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
 * Check if the user's quotas need a monthly reset.
 * If quotaResetDate is in a previous month, reset counters to 0.
 */
async function resetQuotaIfNeeded(userId: string, currentResetDate: Date): Promise<boolean> {
    const now = new Date();
    const resetMonth = currentResetDate.getMonth();
    const resetYear = currentResetDate.getFullYear();

    if (now.getMonth() !== resetMonth || now.getFullYear() !== resetYear) {
        await prisma.user.update({
            where: { id: userId },
            data: {
                aiMessageCount: 0,
                whatsappMessageCount: 0,
                quotaResetDate: now,
            },
        });
        return true;
    }
    return false;
}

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
    const user = await prisma.user.findUnique({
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

    // Reset monthly counters if needed
    await resetQuotaIfNeeded(user.id, user.quotaResetDate);

    // Re-fetch after potential reset
    const freshUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { aiMessageCount: true, whatsappMessageCount: true },
    });

    if (!freshUser) return { allowed: false, message: 'Usuário não encontrado' };

    const countField = resource === 'ai' ? 'aiMessageCount' : 'whatsappMessageCount';
    const currentCount = freshUser[countField];
    const limit = QUOTA_LIMITS[subStatus][resource];

    if (currentCount >= limit) {
        return {
            allowed: false,
            message: `Limite mensal de ${limit} mensagens ${resource === 'ai' ? 'de IA' : 'do WhatsApp'} atingido. Seu plano renova no próximo mês.`,
        };
    }

    // Increment counter
    await prisma.user.update({
        where: { id: userId },
        data: { [countField]: { increment: 1 } },
    });

    return { allowed: true };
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
