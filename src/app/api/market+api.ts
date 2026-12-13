// Homepage "market today": big index funds plus general market headlines.
import { cachedJson, errorResponse, finnhub } from '@/lib/finnhub';
import { MARKET_FUNDS } from '@/lib/market';
import type { MarketData, NewsItem } from '@/lib/types';

type Quote = { c: number; d: number | null; dp: number | null; t: number };
type RawNews = { headline?: string; source?: string; url?: string; datetime?: number; summary?: string }[];

export async function GET() {
  try {
    const quotes = await Promise.all(
      MARKET_FUNDS.map((f) => finnhub<Quote>('/quote', { symbol: f.symbol }, 30).catch(() => null)),
    );
    const news = await finnhub<RawNews>('/news', { category: 'general' }, 900).catch(() => [] as RawNews);
    const body: MarketData = {
      funds: MARKET_FUNDS.map((f, i) => {
        const q = quotes[i];
        return { ...f, price: q?.c || null, change: q?.d ?? null, changePct: q?.dp ?? null, time: q?.t ? q.t * 1000 : null };
      }),
      news: (Array.isArray(news) ? news : [])
        .filter((n) => n.headline && n.url?.startsWith('https://'))
        .slice(0, 8)
        .map<NewsItem>((n) => ({ headline: n.headline!, source: n.source ?? '', url: n.url!, time: (n.datetime ?? 0) * 1000, summary: (n.summary ?? '').slice(0, 300) })),
    };
    return cachedJson(body, 30);
  } catch (e) {
    return errorResponse(e);
  }
}
