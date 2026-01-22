import {
    RISK_THRESHOLDS,
    VOLATILITY_THRESHOLDS,
    VOLUME_RATIO_THRESHOLDS,
    PROJECT_STRENGTH_THRESHOLDS,
    SCORE_WEIGHTS,
    DEFAULTS,
} from '../constants';
import type { Tone, StressMetric } from '../types';

function clamp(n: number, a: number, b: number): number {
    return Math.max(a, Math.min(b, n));
}

export function pct(a: number, b: number): number {
    if (!isFinite(a) || !isFinite(b) || a === 0) return 0;
    return ((b - a) / a) * 100;
}

export function stdevReturns(prices: number[]): number {
    if (prices.length < DEFAULTS.MIN_PRICES_FOR_CALC) return DEFAULTS.VOLATILITY;

    const rets: number[] = [];
    for (let i = 1; i < prices.length; i++) {
        const a = prices[i - 1];
        const b = prices[i];
        if (a && b) {
            rets.push((b - a) / a);
        } else {
            rets.push(0);
        }
    }

    const m = rets.reduce((x, y) => x + y, 0) / rets.length;
    const v = rets.reduce((x, y) => x + (y - m) * (y - m), 0) / rets.length;
    return Math.sqrt(v);
}

export function momentumPct(prices: number[]): number {
    if (prices.length < DEFAULTS.MIN_PRICES_FOR_CALC) return 0;

    const tail = prices.slice(-DEFAULTS.MOMENTUM_TAIL_LENGTH);
    let sum = 0;

    for (let i = 1; i < tail.length; i++) {
        const a = tail[i - 1];
        const b = tail[i];
        if (a && b) {
            sum += (b - a) / a;
        }
    }

    return (sum / (tail.length - 1)) * 100;
}

export function volumeToneFromRatio(r: number | null): { label: string; tone: Tone } {
    if (r === null || !isFinite(r)) {
        return { label: 'Bilinmiyor', tone: 'mid' };
    }

    if (r < VOLUME_RATIO_THRESHOLDS.NORMAL) {
        return { label: 'Normal', tone: 'good' };
    }
    if (r < VOLUME_RATIO_THRESHOLDS.RISING) {
        return { label: 'Artan', tone: 'mid' };
    }
    if (r < VOLUME_RATIO_THRESHOLDS.HIGH) {
        return { label: 'Yüksek', tone: 'mid' };
    }
    return { label: 'Anormal', tone: 'bad' };
}

export function stressLabelFromVol(vol: number): StressMetric {
    if (vol < VOLATILITY_THRESHOLDS.LOW) {
        return { label: 'Düşük', tone: 'good' };
    }
    if (vol < VOLATILITY_THRESHOLDS.MEDIUM) {
        return { label: 'Orta', tone: 'mid' };
    }
    return { label: 'Yüksek', tone: 'bad' };
}

export function stressLabelFromVolumeTone(tone: Tone): StressMetric {
    if (tone === 'good') {
        return { label: 'Düşük', tone: 'good' };
    }
    if (tone === 'mid') {
        return { label: 'Orta', tone: 'mid' };
    }
    return { label: 'Yüksek', tone: 'bad' };
}

export function projectStrength(
    marketCap: number | null,
    ageYears: number | null
): StressMetric {
    let points = 0;

    if (marketCap !== null) {
        if (marketCap >= PROJECT_STRENGTH_THRESHOLDS.MARKET_CAP_HIGH) {
            points += 2;
        } else if (marketCap >= PROJECT_STRENGTH_THRESHOLDS.MARKET_CAP_MEDIUM) {
            points += 1;
        }
    }

    if (ageYears !== null) {
        if (ageYears >= PROJECT_STRENGTH_THRESHOLDS.AGE_HIGH_YEARS) {
            points += 2;
        } else if (ageYears >= PROJECT_STRENGTH_THRESHOLDS.AGE_MEDIUM_YEARS) {
            points += 1;
        }
    }

    if (points >= 3) {
        return { label: 'Güçlü', tone: 'good' };
    }
    if (points >= 1) {
        return { label: 'Orta', tone: 'mid' };
    }
    return { label: 'Sınırlı', tone: 'mid' };
}

export function computeScore(opts: {
    trend: number;
    mom: number;
    vol: number;
    volumeTone: Tone;
    projTone: Tone;
}): number {
    let s = SCORE_WEIGHTS.BASE;

    s += clamp(
        opts.trend / SCORE_WEIGHTS.TREND_DIVISOR,
        -SCORE_WEIGHTS.TREND_MAX,
        SCORE_WEIGHTS.TREND_MAX
    );

    s += clamp(
        opts.mom / SCORE_WEIGHTS.MOMENTUM_DIVISOR,
        -SCORE_WEIGHTS.MOMENTUM_MAX,
        SCORE_WEIGHTS.MOMENTUM_MAX
    );

    s -= clamp(opts.vol * SCORE_WEIGHTS.VOLATILITY_MULTIPLIER, 0, SCORE_WEIGHTS.VOLATILITY_MAX);

    s += opts.volumeTone === 'good'
        ? SCORE_WEIGHTS.VOLUME_GOOD
        : opts.volumeTone === 'mid'
            ? SCORE_WEIGHTS.VOLUME_MID
            : 0;

    s += opts.projTone === 'good' ? SCORE_WEIGHTS.PROJECT_GOOD : SCORE_WEIGHTS.PROJECT_MID;

    return clamp(Math.round(s), 0, 100);
}
