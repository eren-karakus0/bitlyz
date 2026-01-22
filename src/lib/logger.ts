// Simple logging utility for development and future error tracking integration

import { config } from './config';
import type { AppError } from '../types/errors';

type LogLevel = 'info' | 'warn' | 'error' | 'debug';

interface LogContext {
    [key: string]: unknown;
}

class Logger {
    private log(level: LogLevel, message: string, context?: LogContext): void {
        if (!config.isDevelopment && level === 'debug') {
            return; // Skip debug logs in production
        }

        const timestamp = new Date().toISOString();
        const logData = {
            timestamp,
            level,
            message,
            ...context,
        };

        switch (level) {
            case 'error':
                console.error(`[${timestamp}] ERROR:`, message, context || '');
                break;
            case 'warn':
                console.warn(`[${timestamp}] WARN:`, message, context || '');
                break;
            case 'info':
                console.info(`[${timestamp}] INFO:`, message, context || '');
                break;
            case 'debug':
                console.debug(`[${timestamp}] DEBUG:`, message, context || '');
                break;
        }

        // Future: Send to external logging service (Sentry, LogRocket, etc.)
        // if (config.isProduction && level === 'error') {
        //   sendToExternalService(logData);
        // }
    }

    info(message: string, context?: LogContext): void {
        this.log('info', message, context);
    }

    warn(message: string, context?: LogContext): void {
        this.log('warn', message, context);
    }

    error(message: string, error?: Error | AppError | unknown, context?: LogContext): void {
        const errorContext: LogContext = {
            ...context,
        };

        if (error instanceof Error) {
            errorContext.errorName = error.name;
            errorContext.errorMessage = error.message;
            errorContext.errorStack = error.stack;

            // Add custom error properties if available
            if ('statusCode' in error) {
                errorContext.statusCode = error.statusCode;
            }
            if ('provider' in error) {
                errorContext.provider = error.provider;
            }
            if ('field' in error) {
                errorContext.field = error.field;
            }
        } else if (error) {
            errorContext.error = String(error);
        }

        this.log('error', message, errorContext);
    }

    debug(message: string, context?: LogContext): void {
        this.log('debug', message, context);
    }
}

export const logger = new Logger();
