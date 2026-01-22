import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
import { logger } from '../../../lib/logger';

export async function GET(req: Request): Promise<NextResponse> {
    try {
        const u = new URL(req.url);
        const symbol = u.searchParams.get('symbol') || 'BTC';

        // Using CryptoCompare News API (publicly accessible usually)
        const url = `https://min-api.cryptocompare.com/data/v2/news/?categories=${symbol.toUpperCase()}&excludeCategories=Sponsored`;

        const r = await fetch(url);
        if (!r.ok) throw new Error(`CryptoCompare News API failed: ${r.statusText}`);

        const j = await r.json();
        const news = (j.Data || []).slice(0, 10).map((item: any) => ({
            id: item.id,
            title: item.title,
            url: item.url,
            source: item.source,
            published_on: item.published_on,
            body: item.body,
            image: item.imageurl,
            tags: item.tags
        }));

        return NextResponse.json({ ok: true, news }, { status: 200 });
    } catch (err: any) {
        logger.error('News API error', err);
        return NextResponse.json({ ok: false, error: err?.message || 'Unknown error' }, { status: 500 });
    }
}
