// Price history for the chart. Finnhub's free plan has no price history, so
// this uses Yahoo Finance's public chart endpoint (no key needed). It is not an
// official API: fine for a free personal project, but swap in a licensed
// provider before any commercial launch. If it fails, the app hides the chart.
import { cachedJson } from '@/lib/finnhub';
import type { Chart, ChartRange } from '@/lib/types';

const RANGES: Record<ChartRange, { interval: string; ttl: number }> = {
  '1d': { interval: '5m', ttl: 60 },
  '5d': { interval: '30m', ttl: 300 },
  '1mo': { interval: '1d', ttl: 1800 },
  '3mo': { interval: '1d', ttl: 1800 },
  '1y': { interval: '1d', ttl: 3600 },
  '5y': { interval: '1wk', ttl: 21600 },
};
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const memo = new Map<string, { until: number; body: Chart }>();

type Raw = {
  chart?: {
    result?: {
      meta?: { currency?: string; chartPreviousClose?: number; previousClose?: number; regularMarketPrice?: number };
      timestamp?: number[];
      indicators?: { quote?: { close?: (number | null)[] }[] };
    }[];
  };
};

// Finnhub-style symbols to Yahoo's: BRK.B -> BRK-B.
const toYahoo = (sym: string) => sym.replace('.', '-');

export async function GET(request: Request, { symbol }: { symbol: string }) {
  const sym = decodeURIComponent(symbol).toUpperCase();
  if (!/^[A-Z0-9.\-]{1,15}$/.test(sym)) return Response.json({ error: 'bad_symbol' }, { status: 400 });
  const range = (new URL(request.url).searchParams.get('range') ?? '1d') as ChartRange;
  const cfg = RANGES[range];
  if (!cfg) return Response.json({ error: 'bad_range' }, { status: 400 });

  const key = `${sym}:${range}`;
  const hit = memo.get(key);
  if (hit && hit.until > Date.now()) return cachedJson(hit.body, cfg.ttl);

  try {
    const url = `${process.env.CHART_BASE_URL ?? 'https://query1.finance.yahoo.com'}/v8/finance/chart/${encodeURIComponent(toYahoo(sym))}?range=${range}&interval=${cfg.interval}&includePrePost=false`;
    const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
    if (!res.ok) return Response.json({ error: 'upstream' }, { status: 502 });
    const raw = (await res.json()) as Raw;
    const r = raw.chart?.result?.[0];
    const ts = r?.timestamp ?? [];
    const closes = r?.indicators?.quote?.[0]?.close ?? [];
    const t: number[] = [], p: number[] = [];
    ts.forEach((s, i) => {
      const v = closes[i];
      if (typeof v === 'number' && Number.isFinite(v)) { t.push(s * 1000); p.push(v); }
    });
    // Show the latest live price as the last point of the day chart.
    const live = r?.meta?.regularMarketPrice;
    if (range === '1d' && typeof live === 'number' && t.length) p[p.length - 1] = live;
    if (p.length < 2) return Response.json({ error: 'no_data' }, { status: 404 });
    const body: Chart = {
      range, t, p,
      prevClose: r?.meta?.chartPreviousClose ?? r?.meta?.previousClose ?? null,
      currency: r?.meta?.currency ?? 'USD',
      source: 'Yahoo Finance',
    };
    if (memo.size > 400) memo.delete(memo.keys().next().value as string);
    memo.set(key, { until: Date.now() + cfg.ttl * 1000, body });
    return cachedJson(body, cfg.ttl);
  } catch {
    return Response.json({ error: 'upstream' }, { status: 502 });
  }
}
