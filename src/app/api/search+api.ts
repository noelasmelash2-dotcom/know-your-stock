import { cachedJson, errorResponse, finnhub } from '@/lib/finnhub';
import type { SearchHit } from '@/lib/types';

type Raw = { result?: { description: string; displaySymbol: string; symbol: string; type: string }[] };

// Common stock, ETFs, ADRs and REITs; skip warrants, preferreds, etc.
const KEEP = new Set(['Common Stock', 'ETP', 'ADR', 'REIT', '']);

/** Lower score = shown first. */
function score(hit: SearchHit, q: string) {
  const sym = hit.symbol.toUpperCase();
  const name = hit.name.toUpperCase();
  const Q = q.toUpperCase();
  let s = 0;
  if (sym === Q) s -= 100; // exact ticker
  else if (sym.startsWith(Q)) s -= 30;
  if (name.startsWith(Q)) s -= 40; // "tesla" → TESLA INC
  else if (name.includes(Q)) s -= 10;
  if (sym.includes('.') || sym.includes(':')) s += 50; // foreign/secondary listings after the main US one
  if (hit.type === 'Common Stock') s -= 5;
  return s;
}

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get('q')?.trim() ?? '';
  if (q.length < 1 || q.length > 40) return Response.json({ results: [] });
  try {
    const raw = await finnhub<Raw>('/search', { q: q.toLowerCase() }, 86400);
    const results: SearchHit[] = (raw.result ?? [])
      .filter((r) => KEEP.has(r.type ?? ''))
      .map((r) => ({ symbol: r.symbol, name: r.description, type: r.type }))
      .sort((a, b) => score(a, q) - score(b, q))
      .slice(0, 15);
    return cachedJson({ results }, 3600);
  } catch (e) {
    return errorResponse(e);
  }
}
