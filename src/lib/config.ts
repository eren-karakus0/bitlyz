// Environment configuration management

interface Config {
    apiKeys: {
        coingecko?: string;
        cryptocompare?: string;
    };
    cache: {
        ttl: number;
    };
    isDevelopment: boolean;
    isProduction: boolean;
}

function getConfig(): Config {
    return {
        apiKeys: {
            coingecko: process.env.COINGECKO_API_KEY,
            cryptocompare: process.env.CRYPTOCOMPARE_API_KEY,
        },
        cache: {
            ttl: Number(process.env.NEXT_PUBLIC_API_CACHE_TTL) || 60_000,
        },
        isDevelopment: process.env.NODE_ENV === 'development',
        isProduction: process.env.NODE_ENV === 'production',
    };
}

export const config = getConfig();
