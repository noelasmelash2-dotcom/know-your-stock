// Client side: talks only to our own API routes, never to the data provider.
import type { Chart, ChartRange, Insights, MarketData, NewsItem, Peer, SearchHit, StockData } from './types';

export class ApiError extends Error {
  constructor(public code: string) { super(code); }
}

// Speed: every answer is kept in memory (and in sessionStorage on the web, so a
// reload is instant too). A fresh copy is reused as is; the same request made
// twice at once is only sent once; peek() hands back even an old copy so pages
// can draw straight away while a new one loads.
type Entry = { at: number; body: unknown };
const memo = new Map<string, Entry>();
const inflight = new Map<string, Promise<unknown>>();
const SS_KEY = 'kys.api.';
const ss = (): Storage | null => {
  try { return typeof sessionStorage === 'undefined' ? null : sessionStorage; } catch { return null; }
};
function remembered(path: string): Entry | undefined {
  const hit = memo.get(path);
  if (hit) return hit;
  try {
    const raw = ss()?.getItem(SS_KEY + path);
    if (raw) { const e = JSON.parse(raw) as Entry; memo.set(path, e); return e; }
  } catch { /* ignore */ }
  return undefined;
}
function keep(path: string, body: unknown) {
  const e = { at: Date.now(), body };
  memo.set(path, e);
  try { ss()?.setItem(SS_KEY + path, JSON.stringify(e)); } catch { /* full: memory copy is enough */ }
}

/** How long each kind of answer counts as fresh, in seconds. */
function freshFor(path: string) {
  if (path.startsWith('/api/stock/') || path === '/api/market') return 20;
  if (path.startsWith('/api/chart/')) return path.includes('range=1d') ? 60 : 900;
  if (path.startsWith('/api/search')) return 3600;
  if (path.startsWith('/api/about')) return 86400;
  return 600; // news, insights, peers
}

async function get<T>(path: string): Promise<T> {
  const hit = remembered(path);
  if (hit && Date.now() - hit.at < freshFor(path) * 1000) return hit.body as T;
  const running = inflight.get(path);
  if (running) return running as Promise<T>;
  const p = (async () => {
    const res = await fetch(path);
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new ApiError(body.error ?? 'network');
    keep(path, body);
    return body as T;
  })().finally(() => inflight.delete(path));
  inflight.set(path, p);
  return p;
}

/** Any copy we already have, however old, without a network request. */
export function peek<T>(path: string): T | undefined {
  return remembered(path)?.body as T | undefined;
}
export const stockPath = (symbol: string) => `/api/stock/${encodeURIComponent(symbol)}`;

/** Start loading a stock before the person opens it (on hover or press-in). */
export function prefetchStock(symbol: string) {
  getStock(symbol).catch(() => {});
  getChart(symbol, '1d').catch(() => {});
}

export const searchStocks = (q: string) =>
  get<{ results: SearchHit[] }>(`/api/search?q=${encodeURIComponent(q)}`).then((r) => r.results);

export const getStock = (symbol: string) => get<StockData>(stockPath(symbol));

export function errorText(e: unknown) {
  const code = e instanceof ApiError ? e.code : 'network';
  switch (code) {
    case 'missing_key': return 'The data key is not set up yet. Add FINNHUB_API_KEY to the .env file and restart.';
    case 'bad_key': return 'The data service rejected the site\'s API key. Check FINNHUB_API_KEY in Vercel and redeploy.';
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

export const chartPath = (symbol: string, range: ChartRange) => `/api/chart/${encodeURIComponent(symbol)}?range=${range}`;
export const getChart = (symbol: string, range: ChartRange) => get<Chart>(chartPath(symbol, range));
