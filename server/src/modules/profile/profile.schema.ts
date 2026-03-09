import { z } from 'zod';

export const phoneSchema = z.object({
    phone: z
        .string()
        .min(10, 'Número deve ter pelo menos 10 dígitos')
        .max(15, 'Número deve ter no máximo 15 dígitos')
        .regex(/^\d+$/, 'Número deve conter apenas dígitos'),
});

export type PhoneInput = z.infer<typeof phoneSchema>;
