// Custom error types for better error handling

export class APIError extends Error {
    constructor(
        message: string,
        public statusCode?: number,
        public provider?: string
    ) {
        super(message);
        this.name = 'APIError';
        Object.setPrototypeOf(this, APIError.prototype);
    }
}

export class ValidationError extends Error {
    constructor(message: string, public field?: string) {
        super(message);
        this.name = 'ValidationError';
        Object.setPrototypeOf(this, ValidationError.prototype);
    }
}

export class NetworkError extends Error {
    constructor(message: string, public originalError?: unknown) {
        super(message);
        this.name = 'NetworkError';
        Object.setPrototypeOf(this, NetworkError.prototype);
    }
}

export type AppError = APIError | ValidationError | NetworkError;
