import { Router, Response } from 'express';
import { authMiddleware, subscriptionMiddleware, AuthRequest } from '../../middleware/auth';
import { asyncHandler } from '../../middleware/asyncHandler';
import { validate } from '../../middleware/validate';
import { successResponse } from '../../utils/response';
import { HttpError } from '../../utils/httpError';
import prisma from '../../config/database';
import { phoneSchema } from './profile.schema';

const router = Router();

router.use(authMiddleware);
router.use(subscriptionMiddleware);

// GET /api/profile/phone
router.get(
    '/phone',
    asyncHandler(async (req: AuthRequest, res: Response) => {
        const session = await prisma.whatsAppSession.findUnique({
            where: { userId: req.user!.id },
            select: { phone: true },
        });

        res.json(successResponse({ phone: session?.phone || null }));
    })
);

// PUT /api/profile/phone
router.put(
    '/phone',
    validate(phoneSchema),
    asyncHandler(async (req: AuthRequest, res: Response) => {
        const { phone } = req.body;

        // Check if phone is already linked to another user
        const existing = await prisma.whatsAppSession.findFirst({
            where: { phone, userId: { not: req.user!.id } },
        });

        if (existing) {
            throw new HttpError(409, 'Este número já está vinculado a outra conta.');
        }

        // Upsert the session with the phone
        await prisma.whatsAppSession.upsert({
            where: { userId: req.user!.id },
            update: { phone, isActive: true },
            create: { userId: req.user!.id, phone, isActive: true },
        });

        res.json(successResponse({ phone }, 'Número vinculado com sucesso!'));
    })
);

export default router;
