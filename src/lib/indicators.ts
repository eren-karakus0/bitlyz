export function calculateSMA(prices: number[], period: number): (number | null)[] {
    const sma: (number | null)[] = [];
    for (let i = 0; i < prices.length; i++) {
        if (i < period - 1) {
            sma.push(null);
            continue;
        }
        const sum = prices.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0);
        sma.push(sum / period);
    }
    return sma;
}

export function calculateRSI(prices: number[], period: number = 14): (number | null)[] {
    const rsi: (number | null)[] = [];
    if (prices.length <= period) return Array(prices.length).fill(null);

    let gains = 0;
    let losses = 0;

    for (let i = 1; i <= period; i++) {
        const diff = (prices[i] ?? 0) - (prices[i - 1] ?? 0);
        if (diff >= 0) gains += diff;
        else losses -= diff;
    }

    let avgGain = gains / period;
    let avgLoss = losses / period;

    for (let i = 0; i < period; i++) rsi.push(null);

    rsi.push(100 - (100 / (1 + avgGain / (avgLoss || 1))));

    for (let i = period + 1; i < prices.length; i++) {
        const diff = (prices[i] ?? 0) - (prices[i - 1] ?? 0);
        const gain = diff >= 0 ? diff : 0;
        const loss = diff < 0 ? -diff : 0;

        avgGain = (avgGain * (period - 1) + gain) / period;
        avgLoss = (avgLoss * (period - 1) + loss) / period;

        rsi.push(100 - (100 / (1 + avgGain / (avgLoss || 1))));
    }

    return rsi;
}
