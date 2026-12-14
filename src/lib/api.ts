// Client side: talks only to our own API routes, never to the data provider.
import type { Insights, MarketData, NewsItem, Peer, SearchHit, StockData } from './types';

export class ApiError extends Error {
  constructor(public code: string) { super(code); }
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(path);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(body.error ?? 'network');
  return body as T;
}

export const searchStocks = (q: string) =>
  get<{ results: SearchHit[] }>(`/api/search?q=${encodeURIComponent(q)}`).then((r) => r.results);

export const getStock = (symbol: string) => get<StockData>(`/api/stock/${encodeURIComponent(symbol)}`);

export function errorText(e: unknown) {
  const code = e instanceof ApiError ? e.code : 'network';
  switch (code) {
    case 'missing_key': return 'The data key is not set up yet. Add FINNHUB_API_KEY to the .env file and restart.';
    case 'rate_limited': return 'Too many lookups in a short time. Wait a minute and try again.';
    case 'not_found': return 'We could not find that stock.';
    default: return 'Something went wrong getting the data. Check your connection and try again.';
  }
}

export const getNews = (symbol: string) =>
  get<{ items: NewsItem[] }>(`/api/news/${encodeURIComponent(symbol)}`).then((r) => remember(r.items));

export type About = { text: string; url: string; title: string };
export const getAbout = (name: string) =>
  get<{ about: About | null }>(`/api/about?name=${encodeURIComponent(name)}`).then((r) => r.about);

export const getInsights = (symbol: string) => get<Insights>(`/api/insights/${encodeURIComponent(symbol)}`);

export const getPeers = (symbol: string) =>
  get<{ peers: Peer[] }>(`/api/peers/${encodeURIComponent(symbol)}`).then((r) => r.peers);

export const getMarket = () => get<MarketData>('/api/market').then((m) => { remember(m.news); return m; });

// Stories seen this visit, so tapping one opens its page without another request.
const stories = new Map<string, NewsItem>();
function remember(items: NewsItem[]) { for (const n of items) stories.set(n.id, n); return items; }
export async function getStory(id: string, symbol?: string): Promise<NewsItem | null> {
  if (stories.has(id)) return stories.get(id)!;
  if (symbol) await getNews(symbol).catch(() => []); else await getMarket().catch(() => null);
  return stories.get(id) ?? null;
}
