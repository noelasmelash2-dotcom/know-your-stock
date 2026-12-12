import { cachedJson, errorResponse, finnhub } from '@/lib/finnhub';
import type { SearchHit } from '@/lib/types';

type Raw = { result?: { description: string; displaySymbol: string; symbol: string; type: string }[] };

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get('q')?.trim() ?? '';
  if (q.length < 1 || q.length > 40) return Response.json({ results: [] });
  try {
    const raw = await finnhub<Raw>('/search', { q: q.toLowerCase() }, 86400);
    const results: SearchHit[] = (raw.result ?? [])
      // Common stock and ETFs; skip warrants, preferreds, etc.
      .filter((r) => !r.type || ['Common Stock', 'ETP', 'ADR', 'REIT'].includes(r.type))
      .slice(0, 20)
      .map((r) => ({ symbol: r.symbol, name: r.description, type: r.type }));
    return cachedJson({ results }, 3600);
  } catch (e) {
    return errorResponse(e);
  }
}
