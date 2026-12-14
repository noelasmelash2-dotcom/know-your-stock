import { cachedJson, errorResponse, finnhub } from '@/lib/finnhub';
import { mapNews } from '@/lib/newsMap';


const ymd = (d: Date) => d.toISOString().slice(0, 10);

export async function GET(_request: Request, { symbol }: { symbol: string }) {
  const sym = decodeURIComponent(symbol).toUpperCase();
  if (!/^[A-Z0-9.\-:]{1,20}$/.test(sym)) return Response.json({ error: 'bad_symbol' }, { status: 400 });
  const to = new Date();
  const from = new Date(to.getTime() - 14 * 864e5);
  try {
    const raw = await finnhub<unknown>('/company-news', { symbol: sym, from: ymd(from), to: ymd(to) }, 1800);
    const items = mapNews(raw, 6);
    return cachedJson({ items }, 900);
  } catch (e) {
    return errorResponse(e);
  }
}
