import { Request, Response, NextFunction } from 'express';
import { errorResponse } from '../utils/response';
import { HttpError } from '../utils/httpError';

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction) {
    console.error('❌ Error:', err.message);

    if (err.name === 'JsonWebTokenError') {
        res.status(401).json(errorResponse('Token inválido'));
        return;
    }

    if (err.name === 'TokenExpiredError') {
        res.status(401).json(errorResponse('Token expirado'));
        return;
    }

    if (err.name === 'PrismaClientKnownRequestError') {
        res.status(400).json(errorResponse('Erro de banco de dados'));
        return;
    }

    if (err instanceof HttpError) {
        res.status(err.statusCode).json(errorResponse(err.message));
        return;
    }

    res.status(500).json(
        errorResponse(
            process.env.NODE_ENV === 'production' ? 'Erro interno do servidor' : err.message
        )
    );
}
