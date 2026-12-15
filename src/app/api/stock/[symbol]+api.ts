import { cachedJson, errorResponse, finnhub } from '@/lib/finnhub';
import { knownEtf } from '@/lib/catalog';
import type { StockData } from '@/lib/types';

type Quote = { c: number; d: number | null; dp: number | null; h: number; l: number; o: number; pc: number; t: number };
type Profile = {
  name?: string; ticker?: string; exchange?: string; finnhubIndustry?: string; country?: string;
  currency?: string; marketCapitalization?: number; weburl?: string; logo?: string; ipo?: string;
};
type Series = { period: string; v: number | null }[];
type Metrics = { metric?: Record<string, number | string | null>; series?: { annual?: Record<string, Series> } };

// Keep one value per year, newest first, and drop gaps.
function yearly(s: Series | undefined, max = 6) {
  return (Array.isArray(s) ? s : [])
    .filter((p) => typeof p.v === 'number' && Number.isFinite(p.v))
    .sort((a, b) => b.period.localeCompare(a.period))
    .slice(0, max)
    .map((p) => ({ year: p.period.slice(0, 4), v: p.v as number }));
}

export async function GET(_request: Request, { symbol }: { symbol: string }) {
  const sym = decodeURIComponent(symbol).toUpperCase();
  if (!/^[A-Z0-9.\-:]{1,20}$/.test(sym)) return Response.json({ error: 'bad_symbol' }, { status: 400 });
  try {
    const [quote, profile, metrics] = await Promise.all([
      finnhub<Quote>('/quote', { symbol: sym }, 15),
      finnhub<Profile>('/stock/profile2', { symbol: sym }, 86400).catch(() => ({}) as Profile),
      finnhub<Metrics>('/stock/metric', { symbol: sym, metric: 'all' }, 21600).catch(() => ({}) as Metrics),
    ]);
    // Funds have no company profile on the free plan: use search to learn the name and type.
    let kind: StockData['kind'] = knownEtf(sym) ? 'etf' : 'stock';
    let searchName = knownEtf(sym)?.name;
    if (!profile.name) {
      const found = await finnhub<{ result?: { symbol: string; description: string; type: string }[] }>('/search', { q: sym.toLowerCase() }, 86400)
        .then((r) => r.result?.find((x) => x.symbol.toUpperCase() === sym))
        .catch(() => undefined);
      if (found?.type === 'ETP') kind = 'etf';
      searchName = searchName ?? found?.description;
    }
    if (!profile.name && !quote.c) return Response.json({ error: 'not_found' }, { status: 404 });
    const m: Record<string, number> = {};
    for (const [k, v] of Object.entries(metrics.metric ?? {})) if (typeof v === 'number') m[k] = v;
    const data: StockData = {
      symbol: sym,
      name: profile.name ?? searchName ?? sym,
      kind,
      exchange: profile.exchange ?? '',
      industry: profile.finnhubIndustry ?? '',
      country: profile.country ?? '',
      currency: profile.currency ?? 'USD',
      website: profile.weburl ?? '',
      ipo: profile.ipo ?? '',
      // Free plan quotes cover US listings; others may come back as 0.
      price: quote.c || null,
      change: quote.d,
      changePct: quote.dp,
      dayHigh: quote.h || null,
      dayLow: quote.l || null,
      open: quote.o || null,
      prevClose: quote.pc || null,
      quoteTime: quote.t ? quote.t * 1000 : null,
      marketCapM: profile.marketCapitalization ?? m.marketCapitalization ?? null,
      metrics: m,
      history: { pe: yearly(metrics.series?.annual?.pe), eps: yearly(metrics.series?.annual?.eps) },
      fetchedAt: Date.now(),
    };
    return cachedJson(data, 15);
  } catch (e) {
    return errorResponse(e);
  }
}
