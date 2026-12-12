// Server-only helpers. Import this ONLY from +api.ts files so the key never
// reaches the app bundle.
const BASE = 'https://finnhub.io/api/v1';

export class MissingKeyError extends Error {}

export async function finnhub<T>(path: string, params: Record<string, string>): Promise<T> {
  const token = process.env.FINNHUB_API_KEY;
  if (!token) throw new MissingKeyError('FINNHUB_API_KEY is not set');
  const qs = new URLSearchParams({ ...params, token });
  const res = await fetch(`${BASE}${path}?${qs}`);
  if (res.status === 429) throw new Error('rate_limited');
  if (!res.ok) throw new Error(`finnhub ${res.status}`);
  return res.json() as Promise<T>;
}

export function errorResponse(e: unknown) {
  if (e instanceof MissingKeyError) {
    return Response.json({ error: 'missing_key' }, { status: 500 });
  }
  if (e instanceof Error && e.message === 'rate_limited') {
    return Response.json({ error: 'rate_limited' }, { status: 429 });
  }
  return Response.json({ error: 'upstream' }, { status: 502 });
}
