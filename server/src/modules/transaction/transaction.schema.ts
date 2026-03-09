import { z } from 'zod';

export const createTransactionSchema = z.object({
    amount: z.number().positive('Valor deve ser positivo'),
    description: z.string().min(1, 'Descrição obrigatória'),
    type: z.enum(['INCOME', 'EXPENSE']),
    categoryId: z.string().min(1, 'Categoria obrigatória'),
    date: z.string().optional(),
    source: z.enum(['MANUAL', 'WHATSAPP', 'AI']).default('MANUAL'),
});

export const updateTransactionSchema = createTransactionSchema.partial();

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;
