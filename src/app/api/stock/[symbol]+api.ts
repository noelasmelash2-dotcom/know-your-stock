import { cachedJson, errorResponse } from '@/lib/finnhub';
import { loadStock, NotFound } from '@/lib/stockData';

export async function GET(_request: Request, { symbol }: { symbol: string }) {
  const sym = decodeURIComponent(symbol).toUpperCase();
  if (!/^[A-Z0-9.\-:]{1,20}$/.test(sym)) return Response.json({ error: 'bad_symbol' }, { status: 400 });
  try {
    return cachedJson(await loadStock(sym), 15);
  } catch (e) {
    if (e instanceof NotFound) return Response.json({ error: 'not_found' }, { status: 404 });
    return errorResponse(e);
  }
}
