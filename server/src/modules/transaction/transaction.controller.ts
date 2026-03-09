import { Router, Response } from 'express';
import { authMiddleware, subscriptionMiddleware, AuthRequest } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { createTransactionSchema, updateTransactionSchema } from './transaction.schema';
import { transactionService } from './transaction.service';
import { successResponse, errorResponse } from '../../utils/response';
import { asyncHandler } from '../../middleware/asyncHandler';

const router = Router();

router.use(authMiddleware);
router.use(subscriptionMiddleware);

// GET /api/transactions
router.get('/', asyncHandler(async (req: AuthRequest, res: Response) => {
    const filters = {
        type: req.query.type as string,
        categoryId: req.query.categoryId as string,
        startDate: req.query.startDate as string,
        endDate: req.query.endDate as string,
        page: req.query.page ? parseInt(req.query.page as string) : undefined,
        limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
    };
    const result = await transactionService.findAll(req.user!.id, filters);
    res.json(successResponse(result));
}));

// GET /api/transactions/:id
router.get('/:id', asyncHandler(async (req: AuthRequest, res: Response) => {
    const transaction = await transactionService.findById(req.params.id as string, req.user!.id);
    if (!transaction) {
        res.status(404).json(errorResponse('Transação não encontrada'));
        return;
    }
    res.json(successResponse(transaction));
}));

// POST /api/transactions
router.post('/', validate(createTransactionSchema), asyncHandler(async (req: AuthRequest, res: Response) => {
    const transaction = await transactionService.create(req.body, req.user!.id);
    res.status(201).json(successResponse(transaction, 'Transação criada'));
}));

// PUT /api/transactions/:id
router.put('/:id', validate(updateTransactionSchema), asyncHandler(async (req: AuthRequest, res: Response) => {
    const transaction = await transactionService.update(req.params.id as string, req.body, req.user!.id);
    res.json(successResponse(transaction, 'Transação atualizada'));
}));

// DELETE /api/transactions/:id
router.delete('/:id', asyncHandler(async (req: AuthRequest, res: Response) => {
    await transactionService.delete(req.params.id as string, req.user!.id);
    res.json(successResponse(null, 'Transação deletada'));
}));

export default router;
