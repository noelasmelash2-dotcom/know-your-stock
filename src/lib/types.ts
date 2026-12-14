export type Level = 'beginner' | 'intermediate' | 'advanced';

export type SearchHit = { symbol: string; name: string; type: string };

export type StockData = {
  symbol: string;
  kind: 'stock' | 'etf';
  name: string;
  exchange: string;
  industry: string;
  country: string;
  currency: string;
  website: string;
  ipo: string;
  price: number | null;
  change: number | null;
  changePct: number | null;
  dayHigh: number | null;
  dayLow: number | null;
  quoteTime: number | null;
  marketCapM: number | null;
  metrics: Record<string, number>;
  fetchedAt: number;
};

export type NewsItem = { id: string; headline: string; source: string; url: string; time: number; summary: string; image: string; related: string[] };

export type Insights = {
  ratings: { period: string; buy: number; hold: number; sell: number } | null;
  earnings: { label: string; actual: number; estimate: number; surprisePct: number | null }[];
};

export type MarketFund = { symbol: string; name: string; blurb: string; price: number | null; change: number | null; changePct: number | null; time: number | null };
export type MarketData = { funds: MarketFund[]; news: NewsItem[] };
