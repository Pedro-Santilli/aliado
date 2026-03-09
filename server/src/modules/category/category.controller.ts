import { Router, Response } from 'express';
import { authMiddleware, subscriptionMiddleware, AuthRequest } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { createCategorySchema, updateCategorySchema } from './category.schema';
import { categoryService } from './category.service';
import { successResponse, errorResponse } from '../../utils/response';
import { asyncHandler } from '../../middleware/asyncHandler';

const router = Router();

router.use(authMiddleware);
router.use(subscriptionMiddleware);

// GET /api/categories
router.get('/', asyncHandler(async (req: AuthRequest, res: Response) => {
    const categories = await categoryService.findAll(req.user!.id);
    res.json(successResponse(categories));
}));

// GET /api/categories/:id
router.get('/:id', asyncHandler(async (req: AuthRequest, res: Response) => {
    const category = await categoryService.findById(req.params.id as string, req.user!.id);
    if (!category) {
        res.status(404).json(errorResponse('Categoria não encontrada'));
        return;
    }
    res.json(successResponse(category));
}));

// POST /api/categories
router.post('/', validate(createCategorySchema), asyncHandler(async (req: AuthRequest, res: Response) => {
    const category = await categoryService.create(req.body, req.user!.id);
    res.status(201).json(successResponse(category, 'Categoria criada'));
}));

// PUT /api/categories/:id
router.put('/:id', validate(updateCategorySchema), asyncHandler(async (req: AuthRequest, res: Response) => {
    const category = await categoryService.update(req.params.id as string, req.body, req.user!.id);
    res.json(successResponse(category, 'Categoria atualizada'));
}));

// DELETE /api/categories/:id
router.delete('/:id', asyncHandler(async (req: AuthRequest, res: Response) => {
    await categoryService.delete(req.params.id as string, req.user!.id);
    res.json(successResponse(null, 'Categoria deletada'));
}));

export default router;
