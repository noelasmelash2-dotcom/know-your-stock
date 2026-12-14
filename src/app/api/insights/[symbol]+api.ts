// Analyst ratings and recent earnings vs expectations (both on Finnhub's free plan).
import { cachedJson, errorResponse, finnhub } from '@/lib/finnhub';
import type { Insights } from '@/lib/types';

type Rec = { period: string; strongBuy: number; buy: number; hold: number; sell: number; strongSell: number }[];
type Cal = { earningsCalendar?: { date: string; hour: string; epsEstimate: number | null; symbol: string }[] };
type Earn = { period: string; actual: number | null; estimate: number | null; surprisePercent: number | null; quarter: number; year: number }[];

export async function GET(_request: Request, { symbol }: { symbol: string }) {
  const sym = decodeURIComponent(symbol).toUpperCase();
  if (!/^[A-Z0-9.\-:]{1,20}$/.test(sym)) return Response.json({ error: 'bad_symbol' }, { status: 400 });
  try {
    const today = new Date().toISOString().slice(0, 10);
    const later = new Date(Date.now() + 120 * 864e5).toISOString().slice(0, 10);
    const [rec, earn, cal] = await Promise.all([
      finnhub<Rec>('/stock/recommendation', { symbol: sym }, 43200).catch(() => [] as Rec),
      finnhub<Earn>('/stock/earnings', { symbol: sym, limit: '4' }, 43200).catch(() => [] as Earn),
      finnhub<Cal>('/calendar/earnings', { symbol: sym, from: today, to: later }, 43200).catch(() => ({}) as Cal),
    ]);
    const next = (cal.earningsCalendar ?? []).filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date))[0];
    const latest = Array.isArray(rec) ? [...rec].sort((a, b) => b.period.localeCompare(a.period))[0] : undefined;
    const body: Insights = {
      ratings: latest
        ? { period: latest.period, buy: latest.strongBuy + latest.buy, hold: latest.hold, sell: latest.sell + latest.strongSell }
        : null,
      earnings: (Array.isArray(earn) ? earn : [])
        .filter((e) => e.actual != null && e.estimate != null)
        .slice(0, 4)
        .map((e) => ({ label: `Q${e.quarter} ${e.year}`, actual: e.actual!, estimate: e.estimate!, surprisePct: e.surprisePercent })),
      nextEarnings: next ? { date: next.date, hour: next.hour ?? '', epsEstimate: next.epsEstimate ?? null } : null,
    };
    return cachedJson(body, 3600);
  } catch (e) {
    return errorResponse(e);
  }
}
