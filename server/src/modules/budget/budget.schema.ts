import { z } from 'zod';

export const createBudgetSchema = z.object({
    amount: z.number().positive('Valor deve ser positivo'),
    month: z.number().min(1).max(12),
    year: z.number().min(2020).max(2100),
    categoryId: z.string().min(1, 'Categoria obrigatória'),
});

export const updateBudgetSchema = createBudgetSchema.partial();
