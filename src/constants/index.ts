// Application constants and configuration values

// Risk score thresholds
export const RISK_THRESHOLDS = {
    LOW: 70,
    MEDIUM: 40,
} as const;

// Cache configuration
export const CACHE_TTL_MS = 60_000; // 60 seconds

// API endpoints
export const API_ENDPOINTS = {
    COINGECKO: 'https://api.coingecko.com/api/v3',
    CRYPTOCOMPARE: 'https://min-api.cryptocompare.com',
    BINANCE: 'https://api.binance.com',
    ALTERNATIVE: 'https://api.alternative.me/fng/',
} as const;

// Volatility thresholds
export const VOLATILITY_THRESHOLDS = {
    LOW: 0.03,
    MEDIUM: 0.06,
} as const;

// Volume ratio thresholds
export const VOLUME_RATIO_THRESHOLDS = {
    NORMAL: 1.2,
    RISING: 1.8,
    HIGH: 2.5,
} as const;

// Project strength thresholds
export const PROJECT_STRENGTH_THRESHOLDS = {
    MARKET_CAP_HIGH: 1e11, // 100B
    MARKET_CAP_MEDIUM: 1e10, // 10B
    AGE_HIGH_YEARS: 5,
    AGE_MEDIUM_YEARS: 2,
} as const;

// Score calculation weights
export const SCORE_WEIGHTS = {
    BASE: 50,
    TREND_DIVISOR: 3,
    TREND_MAX: 20,
    MOMENTUM_DIVISOR: 2,
    MOMENTUM_MAX: 15,
    VOLATILITY_MULTIPLIER: 900,
    VOLATILITY_MAX: 20,
    VOLUME_GOOD: 10,
    VOLUME_MID: 5,
    PROJECT_GOOD: 10,
    PROJECT_MID: 5,
} as const;

// Default values
export const DEFAULTS = {
    COIN: 'bitcoin',
    DAYS: 30,
    VOLATILITY: 0.05,
    SEARCH_DEBOUNCE_MS: 220,
    MIN_SEARCH_LENGTH: 2,
    MAX_SEARCH_RESULTS: 12,
    MIN_PRICES_FOR_CALC: 8,
    MOMENTUM_TAIL_LENGTH: 6,
} as const;

// Chart configuration
export const CHART_CONFIG = {
    PRICE_HEIGHT: 320,
    VOLUME_HEIGHT: 180,
    GRID_LINES: [0, 25, 50, 75, 100],
    STROKE_WIDTH: 2.6,
    CIRCLE_RADIUS: 2.2,
} as const;

// Trend thresholds
export const TREND_THRESHOLDS = {
    UP: 2,
    DOWN: -2,
} as const;

// Significant change threshold
export const SIGNIFICANT_CHANGE_24H = 5; // percent
