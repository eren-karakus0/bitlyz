import { dayLabel } from './format';

export function exportToCSV(symbol: string, prices: { t: number, v: number }[]) {
    if (prices.length === 0) return;

    const headers = 'Tarih,Fiyat ($)\n';
    const rows = prices.map(p => `${dayLabel(p.t)},${p.v}`).join('\n');
    const content = headers + rows;

    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `bitlyz_${symbol.toLowerCase()}_data.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}
