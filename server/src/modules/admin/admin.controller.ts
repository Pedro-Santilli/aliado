import { Router, Response } from 'express';
import { authMiddleware, AuthRequest, adminMiddleware } from '../../middleware/auth';
import prisma from '../../config/database';
import { successResponse } from '../../utils/response';
import { asyncHandler } from '../../middleware/asyncHandler';
import { toMoneyNumber } from '../../utils/money';
import { whatsappService } from '../whatsapp/whatsapp.service';

const router = Router();

router.use(authMiddleware);
router.use(adminMiddleware);

// GET /api/admin/settings
router.get('/settings', asyncHandler(async (req: AuthRequest, res: Response) => {
    let settings = await prisma.settings.findUnique({ where: { userId: req.user!.id } });
    if (!settings) {
        settings = await prisma.settings.create({
            data: { userId: req.user!.id },
        });
    }

    res.json(successResponse({
        hasApiKey: !!settings.geminiApiKey,
        maskedApiKey: settings.geminiApiKey ? `••••••••${settings.geminiApiKey.slice(-4)}` : null,
    }));
}));

// PUT /api/admin/settings
router.put('/settings', asyncHandler(async (req: AuthRequest, res: Response) => {
    const current = await prisma.settings.findUnique({
        where: { userId: req.user!.id },
        select: { geminiApiKey: true },
    });

    const inputKey = typeof req.body?.geminiApiKey === 'string' ? req.body.geminiApiKey.trim() : '';
    const clearApiKey = req.body?.clearApiKey === true;
    const isMaskedInput = inputKey.includes('•');

    let nextApiKey = current?.geminiApiKey || null;
    if (clearApiKey) {
        nextApiKey = null;
    } else if (inputKey.length > 0 && !isMaskedInput) {
        nextApiKey = inputKey;
    }

    const settings = await prisma.settings.upsert({
        where: { userId: req.user!.id },
        update: { geminiApiKey: nextApiKey },
        create: { userId: req.user!.id, geminiApiKey: nextApiKey },
    });

    res.json(successResponse({
        hasApiKey: !!settings.geminiApiKey,
        maskedApiKey: settings.geminiApiKey ? `••••••••${settings.geminiApiKey.slice(-4)}` : null,
    }, 'Configurações atualizadas'));
}));

// GET /api/admin/users
router.get('/users', asyncHandler(async (_req: AuthRequest, res: Response) => {
    const users = await prisma.user.findMany({
        select: {
            id: true,
            email: true,
            name: true,
            role: true,
            avatar: true,
            createdAt: true,
            _count: { select: { transactions: true } },
        },
        orderBy: { createdAt: 'desc' },
    });

    res.json(successResponse(users));
}));

// GET /api/admin/stats
router.get('/stats', asyncHandler(async (_req: AuthRequest, res: Response) => {
    const [totalUsers, totalTransactions, totalCategories, totalExpense, totalIncome, anyGeminiKey] = await Promise.all([
        prisma.user.count(),
        prisma.transaction.count(),
        prisma.category.count(),
        prisma.transaction.aggregate({ where: { type: 'EXPENSE' }, _sum: { amount: true } }),
        prisma.transaction.aggregate({ where: { type: 'INCOME' }, _sum: { amount: true } }),
        prisma.settings.findFirst({
            where: { geminiApiKey: { not: null } },
            select: { id: true },
        }),
    ]);

    const whatsappStatus = whatsappService.getStatus().status;

    res.json(successResponse({
        totalUsers,
        totalTransactions,
        totalCategories,
        whatsappStatus,
        geminiConfigured: !!anyGeminiKey,
        totalExpense: toMoneyNumber(totalExpense._sum.amount),
        totalIncome: toMoneyNumber(totalIncome._sum.amount),
    }));
}));

export default router;
