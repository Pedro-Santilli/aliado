import { Request, Response, NextFunction } from 'express';
import { ZodSchema } from 'zod';
import { errorResponse } from '../utils/response';

export function validate(schema: ZodSchema) {
    return (req: Request, res: Response, next: NextFunction) => {
        const result = schema.safeParse(req.body);
        if (!result.success) {
            const errors = result.error.flatten().fieldErrors;
            res.status(400).json(errorResponse('Dados inválidos', JSON.stringify(errors)));
            return;
        }
        req.body = result.data;
        next();
    };
}
