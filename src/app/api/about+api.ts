// "About the company" text from Wikipedia (free, CC BY-SA, needs attribution).
import { cachedJson } from '@/lib/finnhub';

const UA = 'KnowYourStock/1.0 (educational stock explainer)';
// Skip articles about a product, person or place that shares the company's name.
const LOOKS_LIKE_COMPANY = /\b(company|corporation|conglomerate|manufacturer|bank|retailer|firm|business|multinational|holding|fund|etf|operator|provider|chain|developer|producer|maker|insurer|trust)\b/i;
const memo = new Map<string, { until: number; body: unknown }>();

function cleanName(name: string) {
  return name
    .replace(/\b(inc|corp|corporation|co|company|ltd|plc|holdings?|group|sa|nv|ag|class [a-z])\b\.?/gi, '')
    .replace(/[,.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function wiki<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { 'User-Agent': UA, 'Api-User-Agent': UA } });
  if (!res.ok) throw new Error(`wikipedia ${res.status}`);
  return res.json() as Promise<T>;
}

export async function GET(request: Request) {
  const name = new URL(request.url).searchParams.get('name')?.slice(0, 80) ?? '';
  if (!name) return Response.json({ about: null });
  const key = name.toLowerCase();
  const hit = memo.get(key);
  if (hit && hit.until > Date.now()) return cachedJson(hit.body, 86400);
  try {
    const q = cleanName(name) || name;
    const search = await wiki<{ query?: { search?: { title: string }[] } }>(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=3&srsearch=${encodeURIComponent(`${q} company`)}`,
    );
    let about: { text: string; url: string; title: string } | null = null;
    for (const { title } of search.query?.search ?? []) {
      const s = await wiki<{ type?: string; extract?: string; content_urls?: { desktop?: { page?: string } } }>(
        `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`,
      );
      const url = s.content_urls?.desktop?.page ?? '';
      if (s.type === 'standard' && s.extract && url.startsWith('https://') && LOOKS_LIKE_COMPANY.test(s.extract)) {
        about = { text: s.extract, url, title };
        break;
      }
    }
    const body = { about };
    memo.set(key, { until: Date.now() + 7 * 864e5, body });
    return cachedJson(body, 86400);
  } catch {
    return Response.json({ about: null });
  }
}
