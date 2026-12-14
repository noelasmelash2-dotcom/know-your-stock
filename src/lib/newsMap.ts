// Turns Finnhub news into our NewsItem shape. Used by the API routes.
import type { NewsItem } from './types';

export type RawNews = {
  id?: number; headline?: string; source?: string; url?: string; datetime?: number;
  summary?: string; image?: string; related?: string; category?: string;
};

export function mapNews(raw: unknown, limit: number): NewsItem[] {
  const seen = new Set<string>();
  return (Array.isArray(raw) ? (raw as RawNews[]) : [])
    .filter((n) => {
      if (!n.headline || !n.url?.startsWith('https://') || seen.has(n.headline)) return false;
      seen.add(n.headline);
      return true;
    })
    .sort((a, b) => (b.datetime ?? 0) - (a.datetime ?? 0))
    .slice(0, limit)
    .map((n) => ({
      id: String(n.id ?? `${n.datetime ?? 0}-${n.headline!.length}`),
      headline: n.headline!,
      source: n.source ?? '',
      url: n.url!,
      time: (n.datetime ?? 0) * 1000,
      summary: (n.summary ?? '').slice(0, 1500),
      image: n.image?.startsWith('https://') ? n.image : '',
      related: (n.related ?? '')
        .split(',')
        .map((t) => t.trim().toUpperCase())
        .filter((t) => /^[A-Z0-9.\-]{1,10}$/.test(t))
        .slice(0, 6),
    }));
}
