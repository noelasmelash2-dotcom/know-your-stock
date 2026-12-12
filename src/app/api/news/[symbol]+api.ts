import { cachedJson, errorResponse, finnhub } from '@/lib/finnhub';
import type { NewsItem } from '@/lib/types';

type Raw = { headline?: string; source?: string; url?: string; datetime?: number; summary?: string }[];

const ymd = (d: Date) => d.toISOString().slice(0, 10);

export async function GET(_request: Request, { symbol }: { symbol: string }) {
  const sym = decodeURIComponent(symbol).toUpperCase();
  if (!/^[A-Z0-9.\-:]{1,20}$/.test(sym)) return Response.json({ error: 'bad_symbol' }, { status: 400 });
  const to = new Date();
  const from = new Date(to.getTime() - 14 * 864e5);
  try {
    const raw = await finnhub<Raw>('/company-news', { symbol: sym, from: ymd(from), to: ymd(to) }, 1800);
    const seen = new Set<string>();
    const items: NewsItem[] = (Array.isArray(raw) ? raw : [])
      .filter((n) => n.headline && n.url?.startsWith('https://') && !seen.has(n.headline) && seen.add(n.headline))
      .sort((a, b) => (b.datetime ?? 0) - (a.datetime ?? 0))
      .slice(0, 6)
      .map((n) => ({
        headline: n.headline!,
        source: n.source ?? '',
        url: n.url!,
        time: (n.datetime ?? 0) * 1000,
        summary: (n.summary ?? '').slice(0, 240),
      }));
    return cachedJson({ items }, 900);
  } catch (e) {
    return errorResponse(e);
  }
}
