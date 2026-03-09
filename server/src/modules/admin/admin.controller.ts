import { Router, Response } from 'express';
import { authMiddleware, AuthRequest, adminMiddleware } from '../../middleware/auth';
import prisma from '../../config/database';
import { successResponse } from '../../utils/response';
import { asyncHandler } from '../../middleware/asyncHandler';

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
        geminiApiKey: settings.geminiApiKey ? '••••••••' + settings.geminiApiKey.slice(-4) : null,
        hasApiKey: !!settings.geminiApiKey,
    }));
}));

// PUT /api/admin/settings
router.put('/settings', asyncHandler(async (req: AuthRequest, res: Response) => {
    const geminiApiKey =
        typeof req.body?.geminiApiKey === 'string' && req.body.geminiApiKey.trim().length > 0
            ? req.body.geminiApiKey.trim()
            : null;

    const settings = await prisma.settings.upsert({
        where: { userId: req.user!.id },
        update: { geminiApiKey },
        create: { userId: req.user!.id, geminiApiKey },
    });

    res.json(successResponse({
        hasApiKey: !!settings.geminiApiKey,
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
    const [userCount, transactionCount, totalExpense, totalIncome] = await Promise.all([
        prisma.user.count(),
        prisma.transaction.count(),
        prisma.transaction.aggregate({ where: { type: 'EXPENSE' }, _sum: { amount: true } }),
        prisma.transaction.aggregate({ where: { type: 'INCOME' }, _sum: { amount: true } }),
    ]);

    res.json(successResponse({
        userCount,
        transactionCount,
        totalExpense: totalExpense._sum.amount || 0,
        totalIncome: totalIncome._sum.amount || 0,
    }));
}));

export default router;
