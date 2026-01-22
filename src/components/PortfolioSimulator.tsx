'use client';

import { useState, useEffect } from 'react';
import { fmtUSD, fmtPct } from '../lib/format';

interface PortfolioSimulatorProps {
    coinId: string;
    symbol: string;
    currentPrice: number;
}

interface PortfolioData {
    amount: number;
    buyPrice: number;
}

export default function PortfolioSimulator({ coinId, symbol, currentPrice }: PortfolioSimulatorProps) {
    const [amount, setAmount] = useState<string>('');
    const [buyPrice, setBuyPrice] = useState<string>('');
    const [savedData, setSavedData] = useState<PortfolioData | null>(null);

    useEffect(() => {
        const key = `portfolio_${coinId}`;
        const stored = localStorage.getItem(key);
        if (stored) {
            try {
                const parsed = JSON.parse(stored);
                setSavedData(parsed);
                setAmount(parsed.amount.toString());
                setBuyPrice(parsed.buyPrice.toString());
            } catch (e) {
                console.error('Failed to parse portfolio data', e);
            }
        } else {
            setSavedData(null);
            setAmount('');
            setBuyPrice('');
        }
    }, [coinId]);

    const handleSave = () => {
        const data: PortfolioData = {
            amount: parseFloat(amount) || 0,
            buyPrice: parseFloat(buyPrice) || 0
        };
        localStorage.setItem(`portfolio_${coinId}`, JSON.stringify(data));
        setSavedData(data);
    };

    const handleClear = () => {
        localStorage.removeItem(`portfolio_${coinId}`);
        setSavedData(null);
        setAmount('');
        setBuyPrice('');
    };

    const currentValue = (savedData?.amount || 0) * currentPrice;
    const initialValue = (savedData?.amount || 0) * (savedData?.buyPrice || 0);
    const profitLoss = currentValue - initialValue;
    const profitLossPct = initialValue > 0 ? (profitLoss / initialValue) * 100 : 0;

    return (
        <div className="card" style={{ marginTop: 14 }}>
            <div className="h2">Portföy Simülatörü</div>
            <div className="muted" style={{ marginBottom: 12 }}>{symbol.toUpperCase()} yatırımlarınızı takip edin.</div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
                <div>
                    <div className="k">Miktar</div>
                    <input
                        className="input"
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="Örn: 0.5"
                        style={{ width: '100%', minWidth: 'auto', marginTop: 4 }}
                    />
                </div>
                <div>
                    <div className="k">Alış Fiyatı ($)</div>
                    <input
                        className="input"
                        type="number"
                        value={buyPrice}
                        onChange={(e) => setBuyPrice(e.target.value)}
                        placeholder="Örn: 45000"
                        style={{ width: '100%', minWidth: 'auto', marginTop: 4 }}
                    />
                </div>
            </div>

            <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                <button className="btn" style={{ flex: 1, fontSize: 13 }} onClick={handleSave}>KAYDET</button>
                {savedData && <button className="btn" style={{ background: 'var(--down)', fontSize: 13 }} onClick={handleClear}>SİL</button>}
            </div>

            {savedData && savedData.amount > 0 && (
                <div className="banner" style={{ margin: 0, padding: 12 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                        <div className="kv">
                            <div className="k">Güncel Değer</div>
                            <div className="v">{fmtUSD(currentValue)}</div>
                        </div>
                        <div className="kv">
                            <div className="k">Kâr / Zarar</div>
                            <div className="v" style={{ color: profitLoss >= 0 ? 'var(--good)' : 'var(--down)' }}>
                                {fmtUSD(profitLoss)} ({fmtPct(profitLossPct)})
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
