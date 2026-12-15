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
  open: number | null;
  prevClose: number | null;
  quoteTime: number | null;
  marketCapM: number | null;
  metrics: Record<string, number>;
  /** Yearly history from the company's filings, newest first (up to 6 years). */
  history: { pe: YearValue[]; eps: YearValue[] };
  fetchedAt: number;
};

export type YearValue = { year: string; v: number };

export type NewsItem = { id: string; headline: string; source: string; url: string; time: number; summary: string; image: string; related: string[] };

export type Insights = {
  ratings: { period: string; buy: number; hold: number; sell: number } | null;
  earnings: { label: string; actual: number; estimate: number; surprisePct: number | null }[];
  nextEarnings: { date: string; hour: string; epsEstimate: number | null } | null;
};

export type Peer = { symbol: string; name: string; price: number | null; changePct: number | null };

export type MarketFund = { symbol: string; name: string; blurb: string; price: number | null; change: number | null; changePct: number | null; time: number | null };
export type SectorTile = { symbol: string; name: string; changePct: number | null };
export type MarketData = { funds: MarketFund[]; news: NewsItem[]; sectors: SectorTile[] };

export type ChartRange = '1d' | '5d' | '1mo' | '3mo' | '1y' | '5y';
/** Price history: times in ms and prices, oldest first. prevClose is the close before the range starts. */
export type Chart = { range: ChartRange; t: number[]; p: number[]; prevClose: number | null; currency: string; source: string };
