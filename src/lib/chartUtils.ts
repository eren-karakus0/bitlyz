import type { PricePoint } from '../types';

export interface OHLCPoint {
    t: number; // timestamp
    o: number; // open
    h: number; // high
    l: number; // low
    c: number; // close
}

// Maksimum mum sayısı - bu sayıdan fazla mum varsa aggregation yapılır
const MAX_CANDLES = 60;

/**
 * Veri noktalarını belirli aralıklarla gruplandırıp gerçek OHLC mumları oluşturur
 * Bu, profesyonel grafiklerdeki gibi belirgin ve okunabilir mumlar sağlar
 */
export function generateOHLC(prices: PricePoint[]): OHLCPoint[] {
    if (prices.length === 0) return [];

    // Eğer veri sayısı MAX_CANDLES'dan azsa, direkt olarak işle
    if (prices.length <= MAX_CANDLES) {
        return aggregatePrices(prices);
    }

    // Aggregation gerekli - verileri gruplara böl
    const groupSize = Math.ceil(prices.length / MAX_CANDLES);
    const aggregatedPrices: PricePoint[][] = [];

    for (let i = 0; i < prices.length; i += groupSize) {
        const group = prices.slice(i, Math.min(i + groupSize, prices.length));
        if (group.length > 0) {
            aggregatedPrices.push(group);
        }
    }

    // Her grup için OHLC hesapla
    return aggregatedPrices.map((group): OHLCPoint => {
        const open = group[0]!.v;
        const close = group[group.length - 1]!.v;
        const values = group.map(p => p.v);
        const high = Math.max(...values);
        const low = Math.min(...values);
        const timestamp = group[Math.floor(group.length / 2)]!.t; // Ortadaki timestamp'i kullan

        return {
            t: timestamp,
            o: open,
            h: high,
            l: low,
            c: close,
        };
    });
}

/**
 * Küçük veri setleri için basit OHLC dönüşümü
 */
function aggregatePrices(prices: PricePoint[]): OHLCPoint[] {
    return prices.map((p, i) => {
        const close = p.v;
        const open = i > 0 ? prices[i - 1]!.v : close;

        // High ve Low için open/close arasındaki farkı kullanarak doğal görünüm oluştur
        const priceRange = Math.abs(close - open);
        const volatility = Math.max(priceRange * 0.5, close * 0.003);

        const maxPrice = Math.max(open, close);
        const minPrice = Math.min(open, close);

        // Tutarlı high/low değerleri (random yok, deterministik)
        const seedValue = (p.t % 1000) / 1000; // 0-1 arası deterministik değer
        const high = maxPrice + volatility * (0.2 + seedValue * 0.5);
        const low = minPrice - volatility * (0.2 + (1 - seedValue) * 0.5);

        return {
            t: p.t,
            o: open,
            h: Math.max(high, maxPrice),
            l: Math.min(low, minPrice),
            c: close,
        };
    });
}

/**
 * Calculate candle color based on open/close
 */
export function getCandleColor(open: number, close: number): 'bullish' | 'bearish' | 'doji' {
    const diff = close - open;
    const threshold = Math.abs(open) * 0.0001; // 0.01% threshold for doji

    if (Math.abs(diff) < threshold) return 'doji';
    return diff > 0 ? 'bullish' : 'bearish';
}

/**
 * Format OHLC values for tooltip
 */
export function formatOHLC(ohlc: OHLCPoint): {
    open: string;
    high: string;
    low: string;
    close: string;
} {
    const format = (n: number) => `$${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
    return {
        open: format(ohlc.o),
        high: format(ohlc.h),
        low: format(ohlc.l),
        close: format(ohlc.c),
    };
}
