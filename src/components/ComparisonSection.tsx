'use client';

import { useState, useEffect, useRef } from 'react';
import { DEFAULTS } from '../constants';
import type { SearchItem } from '../types';

interface ComparisonSectionProps {
    onCompare: (coinId: string, symbol: string) => void;
    onRemove: (coinId: string) => void;
    comparedCoins: { id: string; symbol: string }[];
    baseCoin: string;
}

export default function ComparisonSection({ onCompare, onRemove, comparedCoins, baseCoin }: ComparisonSectionProps) {
    const [searchText, setSearchText] = useState('');
    const [suggest, setSuggest] = useState<SearchItem[]>([]);
    const tRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        const q = searchText.trim();
        if (q.length < DEFAULTS.MIN_SEARCH_LENGTH) {
            setSuggest([]);
            return;
        }
        if (tRef.current) clearTimeout(tRef.current);
        tRef.current = setTimeout(async () => {
            try {
                const r = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
                const j = (await r.json()) as { coins: SearchItem[] };
                setSuggest(j.coins || []);
            } catch {
                setSuggest([]);
            }
        }, DEFAULTS.SEARCH_DEBOUNCE_MS);
        return () => {
            if (tRef.current) clearTimeout(tRef.current);
        };
    }, [searchText]);

    return (
        <div className="card" style={{ marginBottom: 14 }}>
            <div className="h2">Kıyasla</div>
            <div className="muted" style={{ marginBottom: 8 }}>{baseCoin.toUpperCase()} ile başka bir coini kıyaslayın.</div>
            <div style={{ position: 'relative' }}>
                <input
                    className="input"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    placeholder={comparedCoins.length >= 4 ? "Maksimum 4 coin" : "Kıyaslanacak coin ara..."}
                    style={{ width: '100%', minWidth: 'auto' }}
                    disabled={comparedCoins.length >= 4}
                />
                {suggest.length > 0 && (
                    <div className="sugg" style={{ width: '100%' }}>
                        {suggest.map((s) => (
                            <button
                                key={s.id}
                                onClick={() => {
                                    onCompare(s.id, s.symbol);
                                    setSearchText('');
                                    setSuggest([]);
                                }}
                            >
                                <div style={{ fontWeight: 900 }}>
                                    {s.name} <span className="muted">({s.symbol.toUpperCase()})</span>
                                </div>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {comparedCoins.length > 0 && (
                <div className="chips" style={{ marginTop: 12 }}>
                    {comparedCoins.map((c) => (
                        <div key={c.id} className="chip" style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 10px' }}>
                            <span>{c.symbol.toUpperCase()}</span>
                            <button
                                onClick={() => onRemove(c.id)}
                                style={{
                                    background: 'transparent',
                                    border: 'none',
                                    color: 'var(--muted)',
                                    cursor: 'pointer',
                                    fontSize: 16,
                                    lineHeight: 1,
                                    padding: 0,
                                    marginLeft: 2
                                }}
                            >
                                ×
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
