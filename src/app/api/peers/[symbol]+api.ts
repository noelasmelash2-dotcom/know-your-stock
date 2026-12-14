// "Similar companies": Finnhub's peer list (same industry), with today's move for each.
import { cachedJson, errorResponse, finnhub } from '@/lib/finnhub';
import type { Peer } from '@/lib/types';

type Quote = { c: number; dp: number | null };
type Profile = { name?: string };

export async function GET(_request: Request, { symbol }: { symbol: string }) {
  const sym = decodeURIComponent(symbol).toUpperCase();
  if (!/^[A-Z0-9.\-:]{1,20}$/.test(sym)) return Response.json({ error: 'bad_symbol' }, { status: 400 });
  try {
    const list = await finnhub<string[]>('/stock/peers', { symbol: sym }, 86400).catch(() => [] as string[]);
    const others = (Array.isArray(list) ? list : []).filter((p) => p && p.toUpperCase() !== sym).slice(0, 5);
    const peers: Peer[] = await Promise.all(
      others.map(async (p) => {
        const [q, prof] = await Promise.all([
          finnhub<Quote>('/quote', { symbol: p }, 60).catch(() => null),
          finnhub<Profile>('/stock/profile2', { symbol: p }, 86400).catch(() => ({}) as Profile),
        ]);
        return { symbol: p, name: prof.name ?? p, price: q?.c || null, changePct: q?.c ? q.dp : null };
      }),
    );
    return cachedJson({ peers }, 300);
  } catch (e) {
    return errorResponse(e);
  }
}
