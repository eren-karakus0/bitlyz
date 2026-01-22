import { NextResponse } from 'next/server';
import { cgSearch } from '../../../lib/providers';
import { logger } from '../../../lib/logger';
import { APIError } from '../../../types/errors';
import { DEFAULTS } from '../../../constants';
import type { SearchItem } from '../../../types';

export async function GET(req: Request): Promise<NextResponse> {
    const u = new URL(req.url);
    const q = (u.searchParams.get('q') || '').trim();

    if (q.length < DEFAULTS.MIN_SEARCH_LENGTH) {
        return NextResponse.json({ coins: [] });
    }

    try {
        logger.debug('Search request', { query: q });
        const r = await cgSearch(q);
        const coins: SearchItem[] = (r.coins || [])
            .slice(0, DEFAULTS.MAX_SEARCH_RESULTS)
            .map((c) => ({
                id: c.id,
                name: c.name,
                symbol: c.symbol,
            }));

        logger.debug('Search successful', { query: q, resultCount: coins.length });
        return NextResponse.json({ coins });
    } catch (error) {
        if (error instanceof APIError) {
            logger.error('Search API error', error, { query: q, provider: error.provider });
        } else {
            logger.error('Search unexpected error', error, { query: q });
        }
        return NextResponse.json({ coins: [] });
    }
}
