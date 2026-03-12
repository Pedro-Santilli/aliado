/**
 * Structured logging utility for better observability
 * Supports different log levels and formats
 */

import fs from 'fs';
import path from 'path';

export enum LogLevel {
    DEBUG = 0,
    INFO = 1,
    WARN = 2,
    ERROR = 3,
    CRITICAL = 4,
}

export enum LogFormat {
    JSON = 'json',
    PRETTY = 'pretty',
    SIMPLE = 'simple',
}

interface LogContext {
    timestamp: string;
    level: keyof typeof LogLevel;
    message: string;
    error?: Error;
    environment?: string;
    context?: {
        userId?: string;
        endpoint?: string;
        method?: string;
        ip?: string;
        statusCode?: number;
        metadata?: Record<string, any>;
    };
}

export class Logger {
    private level: LogLevel;
    private format: LogFormat;
    private environment: string;

    constructor(level: LogLevel = LogLevel.INFO, format: LogFormat = LogFormat.JSON) {
        this.level = level;
        this.format = format;
        this.environment = process.env.NODE_ENV || 'development';
    }

    private shouldLog(level: LogLevel): boolean {
        return level >= this.level;
    }

    private formatMessage(level: LogLevel, message: string, error?: Error, context?: LogContext['context']): string {
        const timestamp = new Date().toISOString();
        const levelLabel = LogLevel[level] as keyof typeof LogLevel;
        const logMessage: LogContext = {
            timestamp,
            level: levelLabel,
            message,
            environment: this.environment,
            ...(error && { error: error as unknown as Error, stack: error.stack }),
            ...(context && { context }),
        };

        switch (this.format) {
            case LogFormat.JSON:
                return JSON.stringify(logMessage);
            case LogFormat.PRETTY:
                const levelTag = this.getLevelTag(levelLabel);
                const contextStr = context ? this.formatContext(context) : '';
                return `[${timestamp}] ${levelTag} ${message}${contextStr} ${error ? this.formatError(error) : ''}`;
            case LogFormat.SIMPLE:
                return `[${timestamp}] [${levelLabel}] ${message}${error ? `: ${error.message}` : ''}`;
        }
    }

    private formatContext(context: LogContext['context']): string {
        const parts: string[] = [];
        if (context && context.userId) {
            parts.push(`user=${context.userId.substring(0, 8)}`);
        }
        if (context && context.endpoint) {
            parts.push(`endpoint=${context.endpoint}`);
        }
        if (context && context.method) {
            parts.push(`method=${context.method}`);
        }
        if (context && context.ip) {
            parts.push(`ip=${context.ip}`);
        }
        if (context && context.statusCode) {
            parts.push(`status=${context.statusCode}`);
        }
        return parts.length > 0 ? ` [${parts.join(', ')}]` : '';
    }

    private formatError(error: Error): string {
        if (!error.stack) {
            return error.message;
        }
        const stack = error.stack?.split('\n').slice(0, 3).join('\n');
        return `${error.message}\n${stack}`;
    }

    private getLevelTag(level: string): string {
        return `[${level}]`;
    }

    private writeLog(level: LogLevel, message: string, error?: Error, context?: LogContext['context']): void {
        if (!this.shouldLog(level)) {
            return;
        }

        const formattedMessage = this.formatMessage(level, message, error, context);

        if (this.environment === 'production') {
            this.writeToFile(formattedMessage);
        } else {
            console.log(formattedMessage);
        }
    }

    private writeToFile(message: string): void {
        const logsDir = path.join(process.cwd(), 'logs');
        if (!fs.existsSync(logsDir)) {
            fs.mkdirSync(logsDir, { recursive: true });
        }

        const date = new Date().toISOString().split('T')[0];
        const logFile = path.join(logsDir, `${date}.log`);

        fs.appendFileSync(logFile, message + '\n');
    }

    debug(message: string, context?: LogContext['context']): void {
        this.writeLog(LogLevel.DEBUG, message, undefined, context);
    }

    info(message: string, context?: LogContext['context']): void {
        this.writeLog(LogLevel.INFO, message, undefined, context);
    }

    warn(message: string, context?: LogContext['context']): void {
        this.writeLog(LogLevel.WARN, message, undefined, context);
    }

    error(message: string, error?: Error, context?: LogContext['context']): void {
        this.writeLog(LogLevel.ERROR, message, error, context);
    }

    critical(message: string, error?: Error, context?: LogContext['context']): void {
        this.writeLog(LogLevel.CRITICAL, message, error, context);
    }

    logRequest(method: string, endpoint: string, statusCode: number, ip?: string, userId?: string): void {
        const level = statusCode >= 500 ? LogLevel.ERROR : (statusCode >= 400 ? LogLevel.WARN : LogLevel.INFO);
        this.writeLog(level, `HTTP ${method} ${endpoint}`, undefined, {
            ip,
            method,
            endpoint,
            statusCode,
            userId,
        });
    }

    logError(error: Error, context?: LogContext['context']): void {
        this.error(error.message || 'Unknown error', error, context);
    }

    logPerformance(operation: string, duration: number, metadata?: Record<string, any>): void {
        this.info(`Performance: ${operation} completed in ${duration}ms`, {
            endpoint: 'performance',
            method: operation,
            ...(metadata && { ...metadata }),
        });
    }

    logSecurity(event: string, details: Record<string, any>): void {
        this.warn(`Security Event: ${event}`, {
            endpoint: 'security',
            method: event,
            ...details,
        });
    }

    logDatabase(operation: string, error?: Error, duration?: number): void {
        const context = {
            endpoint: 'database',
            method: operation,
            ...(duration && { metadata: { duration } }),
        };
        if (error) {
            this.error(`Database Error: ${operation}`, error, context);
        } else {
            this.info(`Database Operation: ${operation}`, context);
        }
    }
}

// Default logger instance
export const logger = new Logger();

// Convenience functions
export const log = {
    debug: (message: string, context?: LogContext['context']) => logger.debug(message, context),
    info: (message: string, context?: LogContext['context']) => logger.info(message, context),
    warn: (message: string, context?: LogContext['context']) => logger.warn(message, context),
    error: (message: string, error?: Error, context?: LogContext['context']) => logger.error(message, error, context),
    critical: (message: string, error?: Error, context?: LogContext['context']) => logger.critical(message, error, context),
    request: (method: string, endpoint: string, statusCode: number, ip?: string, userId?: string) =>
        logger.logRequest(method, endpoint, statusCode, ip, userId),
    performance: (operation: string, duration: number, metadata?: Record<string, any>) =>
        logger.logPerformance(operation, duration, metadata),
    security: (event: string, details: Record<string, any>) =>
        logger.logSecurity(event, details),
    database: (operation: string, error?: Error, duration?: number) =>
        logger.logDatabase(operation, error, duration),
};
