// Server-only helpers. Import this ONLY from +api.ts files so the key never
// reaches the app bundle.
// FINNHUB_BASE_URL lets local tests point at a mock server.
const BASE = process.env.FINNHUB_BASE_URL ?? 'https://finnhub.io/api/v1';

export class MissingKeyError extends Error {}

// Small in-memory cache. It lives as long as the server instance does, which
// is enough to absorb repeat lookups and stay under the free plan's rate limit.
const cache = new Map<string, { until: number; value: unknown }>();
const MAX_ENTRIES = 500;

export async function finnhub<T>(path: string, params: Record<string, string>, ttlSeconds = 0): Promise<T> {
  const key = `${path}?${new URLSearchParams(params)}`;
  const hit = cache.get(key);
  if (hit && hit.until > Date.now()) return hit.value as T;

  // Trim: a key pasted with a stray space or line break is otherwise rejected.
  const token = process.env.FINNHUB_API_KEY?.trim().replace(/^["']|["']$/g, '');
  if (!token) throw new MissingKeyError('FINNHUB_API_KEY is not set');
  const res = await fetch(`${BASE}${path}?${new URLSearchParams({ ...params, token })}`);
  if (res.status === 429) throw new Error('rate_limited');
  if (res.status === 401) throw new Error('bad_key');
  if (!res.ok) throw new Error(`finnhub ${res.status}`);
  const value = (await res.json()) as T;

  if (ttlSeconds > 0) {
    if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value as string);
    cache.set(key, { until: Date.now() + ttlSeconds * 1000, value });
  }
  return value;
}

/** JSON response that shared caches (like Vercel's CDN) may keep for `seconds`. */
export function cachedJson(body: unknown, seconds: number) {
  return Response.json(body, {
    headers: { 'Cache-Control': `public, max-age=0, s-maxage=${seconds}, stale-while-revalidate=${seconds * 2}` },
  });
}

export function errorResponse(e: unknown) {
  if (e instanceof MissingKeyError) {
    return Response.json({ error: 'missing_key' }, { status: 500 });
  }
  if (e instanceof Error && e.message === 'bad_key') {
    return Response.json({ error: 'bad_key' }, { status: 500 });
  }
  if (e instanceof Error && e.message === 'rate_limited') {
    return Response.json({ error: 'rate_limited' }, { status: 429 });
  }
  return Response.json({ error: 'upstream' }, { status: 502 });
}
