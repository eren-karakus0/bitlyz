// Core data types for the Bitlyz application

export type RiskLevel = 'low' | 'medium' | 'high';

export type Tone = 'good' | 'mid' | 'bad';

export interface PricePoint {
  t: number; // timestamp
  v: number; // value
}

export interface VolumePoint {
  t: number; // timestamp
  v: number; // value
}

export interface OHLCPoint {
  t: number; // timestamp
  o: number; // open
  h: number; // high
  l: number; // low
  c: number; // close
}

export interface SearchItem {
  id: string;
  name: string;
  symbol: string;
}

export interface StressMetric {
  label: string;
  tone: Tone;
}

export interface StressMetrics {
  volatility: StressMetric;
  volume: StressMetric;
  mood: StressMetric;
  overall: StressMetric;
}

export interface ScoreTag {
  k: string;
  v: string;
  tone: Tone;
}

export interface CoinData {
  ok: boolean;
  meta: {
    resolvedInput: string;
    resolvedCoinId: string;
    chartSource: 'coingecko' | 'cryptocompare' | 'synthetic';
    sources: {
      coingecko: boolean;
      cryptocompare: boolean;
      synthetic: boolean;
      binance: boolean;
      alternative: boolean;
    };
    notes: string[];
  };
  coinId: string;
  name: string;
  symbol: string;
  periodDays: number;
  projectSummary: string;
  genesisDate: string | null;
  priceUsd: number;
  openUsd: number;
  closeUsd: number;
  periodChangePct: number;
  change24Pct: number | null;
  marketCapUsd: number | null;
  volume24Usd: number | null;
  circSupply: number | null;
  maxSupply: number | null;
  fdvUsd: number | null;
  athUsd: number | null;
  atlUsd: number | null;
  athDistPct: number | null;
  atlDistPct: number | null;
  prices: PricePoint[];
  volumes: VolumePoint[];
  volumeRatio: number | null;
  volumeLabel: string;
  volumeTone: Tone;
  score: number;
  tags: ScoreTag[];
  stress: StressMetrics;
  conclusion: string;
}

export interface SearchResponse {
  coins: SearchItem[];
}

// CoinGecko API response types
export interface CoinGeckoSearchResponse {
  coins: Array<{
    id: string;
    name: string;
    symbol: string;
    market_cap_rank?: number;
  }>;
}

export interface CoinGeckoCoinResponse {
  id: string;
  name: string;
  symbol: string;
  description?: {
    en?: string;
  };
  genesis_date?: string;
  market_data?: {
    current_price?: { usd?: number };
    market_cap?: { usd?: number };
    total_volume?: { usd?: number };
    circulating_supply?: number;
    max_supply?: number;
    fully_diluted_valuation?: { usd?: number };
    ath?: { usd?: number };
    atl?: { usd?: number };
    price_change_percentage_24h?: number;
  };
}

export interface CoinGeckoMarketChartResponse {
  prices?: Array<[number, number]>;
  total_volumes?: Array<[number, number]>;
}

// CryptoCompare API response types
export interface CryptoCompareHistResponse {
  Data?: {
    Data?: Array<{
      time: number;
      close: number;
      volumeto?: number;
      volumefrom?: number;
    }>;
  };
}

// Binance API response types
export interface Binance24hResponse {
  priceChangePercent?: string;
}

// Alternative.me API response types
export interface FearGreedResponse {
  data?: Array<{
    value?: string;
    value_classification?: string;
  }>;
}
