import { Router, Response } from 'express';
import { authMiddleware, subscriptionMiddleware, AuthRequest } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { createBudgetSchema } from './budget.schema';
import { budgetService } from './budget.service';
import { successResponse } from '../../utils/response';
import { asyncHandler } from '../../middleware/asyncHandler';

const router = Router();

router.use(authMiddleware);
router.use(subscriptionMiddleware);

// GET /api/budgets?month=2&year=2026
router.get('/', asyncHandler(async (req: AuthRequest, res: Response) => {
    const month = req.query.month ? parseInt(req.query.month as string) : undefined;
    const year = req.query.year ? parseInt(req.query.year as string) : undefined;
    const budgets = await budgetService.findAll(req.user!.id, month, year);
    res.json(successResponse(budgets));
}));

// POST /api/budgets
router.post('/', validate(createBudgetSchema), asyncHandler(async (req: AuthRequest, res: Response) => {
    const budget = await budgetService.create(req.body, req.user!.id);
    res.status(201).json(successResponse(budget, 'Orçamento salvo'));
}));

// DELETE /api/budgets/:id
router.delete('/:id', asyncHandler(async (req: AuthRequest, res: Response) => {
    await budgetService.delete(req.params.id as string, req.user!.id);
    res.json(successResponse(null, 'Orçamento deletado'));
}));

export default router;
