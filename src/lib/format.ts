export function fmtUSD(n: number | null | undefined, digits = 2): string {
    if (n === null || n === undefined || !Number.isFinite(Number(n))) return '—';
    return '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: digits });
}

export function fmtUSDbig(n: number | null | undefined): string {
    if (n === null || n === undefined || !Number.isFinite(Number(n))) return '—';

    const v = Number(n);
    if (v >= 1e12) return '$' + (v / 1e12).toFixed(2) + 'T';
    if (v >= 1e9) return '$' + (v / 1e9).toFixed(2) + 'B';
    if (v >= 1e6) return '$' + (v / 1e6).toFixed(2) + 'M';
    return '$' + v.toLocaleString('en-US', { maximumFractionDigits: 0 });
}

export function fmtPct(n: number | null | undefined, digits = 2): string {
    if (n === null || n === undefined || !Number.isFinite(Number(n))) return '—';

    const v = Number(n);
    return (v >= 0 ? '+' : '') + v.toFixed(digits) + '%';
}

export function stripHtml(s: string): string {
    return s
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

export function shortText(s: string, max = 520): string {
    const t = stripHtml(s);
    if (t.length <= max) return t;
    return t.slice(0, max).trimEnd() + '…';
}

export function dayLabel(ts: number): string {
    const d = new Date(ts);
    return d.toLocaleDateString('tr-TR', { month: 'short', day: '2-digit' });
}
