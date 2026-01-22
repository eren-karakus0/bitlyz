import { API_ENDPOINTS, CACHE_TTL_MS } from '../constants';
import { config } from './config';
import { logger } from './logger';
import { APIError } from '../types/errors';
import type {
    CoinGeckoSearchResponse,
    CoinGeckoCoinResponse,
    CoinGeckoMarketChartResponse,
    CryptoCompareHistResponse,
    Binance24hResponse,
    FearGreedResponse,
} from '../types';

const CG = API_ENDPOINTS.COINGECKO;
const CC = API_ENDPOINTS.CRYPTOCOMPARE;
const BIN = API_ENDPOINTS.BINANCE;
const ALT = API_ENDPOINTS.ALTERNATIVE;

interface CacheItem {
    t: number;
    v: unknown;
}

const cache = new Map<string, CacheItem>();
const TTL_MS = config.cache.ttl || CACHE_TTL_MS;

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
    const now = Date.now();
    const hit = cache.get(url);

    if (hit && now - hit.t < TTL_MS) {
        logger.debug('Cache hit', { url });
        return hit.v as T;
    }

    try {
        logger.debug('Fetching from API', { url });
        const r = await fetch(url, init);

        if (!r.ok) {
            const provider = url.includes('coingecko')
                ? 'CoinGecko'
                : url.includes('cryptocompare')
                    ? 'CryptoCompare'
                    : url.includes('binance')
                        ? 'Binance'
                        : 'Unknown';

            throw new APIError(`API request failed: ${r.statusText}`, r.status, provider);
        }

        const j = await r.json();
        cache.set(url, { t: now, v: j });
        return j as T;
    } catch (error) {
        if (error instanceof APIError) {
            throw error;
        }
        logger.error('Fetch failed', error, { url });
        throw new APIError('Network request failed', undefined, 'Network');
    }
}

function buildHeaders(): HeadersInit {
    const headers: HeadersInit = {
        'Content-Type': 'application/json',
    };

    // Add API keys if available
    if (config.apiKeys.coingecko) {
        headers['x-cg-pro-api-key'] = config.apiKeys.coingecko;
    }

    return headers;
}

export async function cgSearch(q: string): Promise<CoinGeckoSearchResponse> {
    const url = `${CG}/search?query=${encodeURIComponent(q)}`;
    return fetchJson<CoinGeckoSearchResponse>(url, {
        cache: 'no-store',
        headers: buildHeaders(),
    });
}

export async function cgCoin(id: string): Promise<CoinGeckoCoinResponse> {
    const url = `${CG}/coins/${id}?localization=false&market_data=true&community_data=false&developer_data=false&sparkline=false`;
    return fetchJson<CoinGeckoCoinResponse>(url, {
        cache: 'no-store',
        headers: buildHeaders(),
    });
}

export async function cgMarketChart(
    id: string,
    days: number
): Promise<CoinGeckoMarketChartResponse> {
    const url = `${CG}/coins/${id}/market_chart?vs_currency=usd&days=${days}`;
    return fetchJson<CoinGeckoMarketChartResponse>(url, {
        cache: 'no-store',
        headers: buildHeaders(),
    });
}

export async function ccHist(days: number, fsym: string): Promise<CryptoCompareHistResponse> {
    const limit = Math.max(1, Math.min(365, days));
    const url = `${CC}/data/v2/histoday?fsym=${encodeURIComponent(fsym)}&tsym=USD&limit=${limit}`;

    const headers: HeadersInit = {};
    if (config.apiKeys.cryptocompare) {
        headers['authorization'] = `Apikey ${config.apiKeys.cryptocompare}`;
    }

    return fetchJson<CryptoCompareHistResponse>(url, {
        cache: 'no-store',
        headers,
    });
}

export async function bin24h(symbolUpper: string): Promise<Binance24hResponse> {
    const url = `${BIN}/api/v3/ticker/24hr?symbol=${symbolUpper}USDT`;
    return fetchJson<Binance24hResponse>(url, {
        cache: 'no-store',
    });
}

export async function fearGreed(): Promise<FearGreedResponse> {
    const url = `${ALT}?limit=1&format=json`;
    return fetchJson<FearGreedResponse>(url, {
        cache: 'no-store',
    });
}
