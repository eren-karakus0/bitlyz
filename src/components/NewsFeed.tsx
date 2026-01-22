'use client';

import { useEffect, useState } from 'react';

interface NewsItem {
    id: string;
    title: string;
    url: string;
    source: string;
    published_on: number;
    body: string;
    image: string;
}

export default function NewsFeed({ symbol }: { symbol: string }) {
    const [news, setNews] = useState<NewsItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!symbol) return;

        async function fetchNews() {
            setLoading(true);
            try {
                const r = await fetch(`/api/news?symbol=${symbol}`);
                const j = await r.json();
                if (j.ok) setNews(j.news);
            } catch (err) {
                console.error('Failed to fetch news', err);
            } finally {
                setLoading(false);
            }
        }

        fetchNews();
    }, [symbol]);

    if (loading) return <div className="card"><div className="muted">Haberler yükleniyor...</div></div>;
    if (news.length === 0) return null;

    return (
        <div className="card" style={{ marginTop: 14 }}>
            <div className="h2">{symbol} Haberleri</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {news.map((item) => (
                    <a
                        key={item.id}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ textDecoration: 'none', color: 'inherit' }}
                    >
                        <div style={{ display: 'flex', gap: 12, alignItems: 'start' }}>
                            {item.image && (
                                <img
                                    src={item.image}
                                    alt=""
                                    style={{ width: 60, height: 60, borderRadius: 8, objectFit: 'cover' }}
                                />
                            )}
                            <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: 700, fontSize: 14 }}>{item.title}</div>
                                <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>
                                    {item.source} • {new Date(item.published_on * 1000).toLocaleDateString()}
                                </div>
                            </div>
                        </div>
                    </a>
                ))}
            </div>
        </div>
    );
}
