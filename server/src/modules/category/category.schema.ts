import { z } from 'zod';

export const createCategorySchema = z.object({
    name: z.string().min(1, 'Nome obrigatório'),
    icon: z.string().default('GEN'),
    color: z.string().default('#6B7280'),
    type: z.enum(['INCOME', 'EXPENSE']).default('EXPENSE'),
});

export const updateCategorySchema = createCategorySchema.partial();

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
