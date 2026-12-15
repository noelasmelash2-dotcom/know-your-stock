// Homepage "market today": big index funds plus general market headlines.
import { cachedJson, errorResponse, finnhub } from '@/lib/finnhub';
import { MARKET_FUNDS, SECTORS } from '@/lib/market';
import { mapNews } from '@/lib/newsMap';
import type { MarketData } from '@/lib/types';

type Quote = { c: number; d: number | null; dp: number | null; t: number };

export async function GET() {
  try {
    const quotes = await Promise.all(
      MARKET_FUNDS.map((f) => finnhub<Quote>('/quote', { symbol: f.symbol }, 30).catch(() => null)),
    );
    const sectorQuotes = await Promise.all(
      SECTORS.map((f) => finnhub<Quote>('/quote', { symbol: f.symbol }, 60).catch(() => null)),
    );
    const news = await finnhub<unknown>('/news', { category: 'general' }, 900).catch(() => []);
    const body: MarketData = {
      funds: MARKET_FUNDS.map((f, i) => {
        const q = quotes[i];
        return { ...f, price: q?.c || null, change: q?.d ?? null, changePct: q?.dp ?? null, time: q?.t ? q.t * 1000 : null };
      }),
      news: mapNews(news, 8),
      sectors: SECTORS.map((f, i) => ({ ...f, changePct: sectorQuotes[i]?.c ? sectorQuotes[i]!.dp : null })),
    };
    return cachedJson(body, 30);
  } catch (e) {
    return errorResponse(e);
  }
}
