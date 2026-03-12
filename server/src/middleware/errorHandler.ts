import { Request, Response, NextFunction } from 'express';
import { errorResponse } from '../utils/response';
import { HttpError } from '../utils/httpError';
import { log } from '../utils/logger';

// Error types for better handling
interface AppError extends Error {
    statusCode?: number;
    isOperational?: boolean;
}

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction) {
    const isProduction = process.env.NODE_ENV === 'production';
    const userId = (_req as any).user?.id;
    const endpoint = _req.url;
    const method = _req.method;
    const ip = _req.ip;

    // Log error with structured logging
    if (err instanceof HttpError) {
        log.error(err.message, err, {
            userId,
            endpoint,
            method,
            ip,
            statusCode: err.statusCode,
        });
    } else {
        log.error('Unexpected error occurred', err, {
            userId,
            endpoint,
            method,
            ip,
        });
    }

    // Handle specific error types
    if (err.name === 'JsonWebTokenError') {
        log.warn('Invalid JWT token attempt', { userId, endpoint, method, ip });
        return res.status(401).json(errorResponse('Token inválido ou malformado'));
    }

    if (err.name === 'TokenExpiredError') {
        log.warn('Expired JWT token attempt', { userId, endpoint, method, ip });
        return res.status(401).json(errorResponse('Token expirado. Por favor, faça login novamente.'));
    }

    if (err.name === 'PrismaClientKnownRequestError') {
        log.warn('Database request error', { userId, endpoint, method, ip });
        return res.status(400).json(errorResponse('Erro de validação de dados ou relacionamento no banco'));
    }

    if (err.name === 'PrismaClientInitializationError') {
        log.critical('Database initialization error', err, { userId, endpoint, method, ip });
        return res.status(503).json(errorResponse('Serviço temporariamente indisponível. Tente novamente em alguns instantes.'));
    }

    // Handle HTTP errors
    if (err instanceof HttpError) {
        return res.status(err.statusCode).json(errorResponse(err.message));
    }

    // Handle Zod validation errors
    if (err.name === 'ZodError') {
        log.warn('Validation error occurred', { userId, endpoint, method, ip });
        return res.status(400).json(errorResponse('Dados inválidos', 'VALIDATION_ERROR'));
    }

    // Handle rate limit errors
    if (err.message?.includes('Too many requests')) {
        log.warn('Rate limit exceeded', { userId, endpoint, method, ip });
        return res.status(429).json(errorResponse('Muitas requisições. Por favor, aguarde e tente novamente.'));
    }

    // Handle database connection errors
    if (err.message?.includes('ECONNREFUSED') || err.message?.includes('connect')) {
        log.error('Database connection error', err, { userId, endpoint, method, ip });
        return res.status(503).json(errorResponse('Erro de conexão com o banco de dados'));
    }

    // Handle WhatsApp service errors
    if (err.message?.includes('WhatsApp') || err.message?.includes('QR') || err.message?.includes('session')) {
        log.error('WhatsApp service error', err, { userId, endpoint, method, ip });
        return res.status(503).json(errorResponse('Erro no serviço WhatsApp. Tente reconectar.'));
    }

    // Generic error handler
    const statusCode = (err as AppError).statusCode || 500;
    const message = isProduction
        ? getGenericErrorMessage(statusCode)
        : err.message || 'Erro interno do servidor';

    log.error(`Returning ${statusCode} error: ${message}`, undefined, {
        userId,
        endpoint,
        method,
        ip,
        statusCode,
    });

    return res.status(statusCode).json(errorResponse(message));
}

// Provide user-friendly messages for common errors
function getGenericErrorMessage(statusCode: number): string {
    switch (statusCode) {
        case 400:
            return 'Solicitação inválida';
        case 401:
            return 'Não autorizado';
        case 403:
            return 'Acesso negado';
        case 404:
            return 'Recurso não encontrado';
        case 429:
            return 'Muitas requisições';
        case 500:
            return 'Erro interno do servidor';
        case 503:
            return 'Serviço temporariamente indisponível';
        default:
            return 'Erro ao processar solicitação';
    }
}
