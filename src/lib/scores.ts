// Stock scorecard, fair-value estimate and performance strip.
// Ideas borrowed from popular research sites (see README "Where the ideas
// came from"), rebuilt from scratch with simple, explainable rules on the
// free Finnhub numbers. Pure functions: no network.
import { figures, pct } from './explain';
import type { StockData } from './types';

const pick = (m: Record<string, number>, ...keys: string[]) => {
  for (const k of keys) if (Number.isFinite(m[k])) return m[k];
  return null;
};
const step = (n: number, cuts: number[], scores: number[]) => {
  for (let i = 0; i < cuts.length; i++) if (n > cuts[i]) return scores[i];
  return scores[scores.length - 1];
};
const avg = (xs: (number | null)[]) => {
  const k = xs.filter((x): x is number => x != null);
  return k.length ? k.reduce((a, b) => a + b, 0) / k.length : null;
};
const clamp = (n: number) => Math.max(0, Math.min(6, n));
const half = (n: number) => Math.round(n * 2) / 2;

export type Factor = { key: string; label: string; score: number | null; grade: string; why: string };

const GRADES: [number, string][] = [
  [6, 'A+'], [5.5, 'A'], [5, 'A-'], [4.5, 'B+'], [4, 'B'], [3.5, 'B-'],
  [3, 'C+'], [2.5, 'C'], [2, 'C-'], [1.5, 'D+'], [1, 'D'], [0, 'F'],
];
export const grade = (score: number | null) => (score == null ? '—' : GRADES.find(([min]) => score >= min)![1]);

/** Six factors scored 0 to 6 (6 is best). Shown as a "snowflake" shape and as letter grades. */
export function scorecard(d: StockData): Factor[] {
  const f = figures(d);
  const m = d.metrics;
  const fv = fairValue(d);

  // Value: cheaper compared to profits (or sales, if there are no profits) scores higher.
  let value: number | null = null;
  let valueWhy = 'Not enough data to judge the price.';
  if (f.pe != null && f.pe > 0) {
    value = step(f.pe, [45, 30, 22, 16, 12], [1, 2, 3, 4, 5, 6]);
    valueWhy = `You pay about $${Math.round(f.pe)} for each $1 of yearly profit.`;
    if (fv) {
      value += fv.ratio < 0.85 ? 1 : fv.ratio > 1.15 ? -1 : 0;
      valueWhy += ` That is ${fv.ratio < 0.85 ? 'cheaper than' : fv.ratio > 1.15 ? 'pricier than' : 'close to'} its usual level.`;
    }
  } else if (f.ps != null) {
    value = Math.min(2, step(f.ps, [10, 6, 3, 1], [1, 2, 3, 4, 5]));
    valueWhy = 'It has no profit right now, so the price is judged against sales instead.';
  }

  // Growth: how fast sales and profit per share grew over the past year.
  const revS = f.revGrowth == null ? null : step(f.revGrowth, [30, 15, 8, 3, 0, -10], [6, 5, 4, 3, 2, 1, 0]);
  const epsS = f.epsGrowth == null ? null : step(f.epsGrowth, [30, 15, 5, 0, -15], [6, 5, 4, 3, 1, 0]);
  const growth = avg([revS, revS, epsS]); // sales count double: they are harder to fake
  const growthWhy = f.revGrowth == null ? 'Not enough data on growth.' : `Sales ${f.revGrowth >= 0 ? 'grew' : 'shrank'} ${pct(Math.abs(f.revGrowth))} over the past year.`;

  // Profits: how much it keeps from sales, and how well it uses shareholders' money.
  const marS = f.netMargin == null ? null : step(f.netMargin, [20, 12, 6, 0, -10], [6, 5, 4, 3, 1, 0]);
  const roeS = f.roe == null ? null : step(f.roe, [25, 15, 8, 0], [6, 5, 4, 3, 1]);
  const profits = avg([marS, roeS]);
  const profitsWhy = f.netMargin == null ? 'Not enough data on profits.' : f.netMargin < 0 ? 'It is losing money right now.' : `It keeps about ${Math.round(f.netMargin)} cents of profit from each $1 of sales.`;

  // Health: low debt and enough short-term cash to pay its bills.
  const deS = f.debtEquity == null ? null : f.debtEquity < 0 ? 1 : step(-f.debtEquity, [-0.3, -0.7, -1.2, -2, -3], [6, 5, 4, 3, 2, 1]);
  const crS = f.currentRatio == null ? null : step(f.currentRatio, [2, 1.5, 1, 0.8], [6, 5, 4, 2, 1]);
  const health = avg([deS, crS]);
  const healthWhy = f.debtEquity == null ? 'Not enough data on debt.' : f.debtEquity < 0 ? 'It owes more than it owns (negative equity).' : f.debtEquity > 2 ? 'It carries a lot of debt.' : f.debtEquity < 0.7 ? 'It has little debt.' : 'It has a normal amount of debt.';

  // Dividend: pays one, at a level the profits can cover, and has been raising it.
  let dividend: number | null = 0;
  let dividendWhy = 'It does not pay a dividend.';
  if (f.divYield && f.divYield > 0) {
    dividend = step(f.divYield, [3, 1.5, 0], [4, 3, 2]);
    if (f.payout != null) dividend += f.payout > 100 ? -1 : f.payout < 75 ? 1 : 0;
    const g5 = pick(m, 'dividendGrowthRate5Y');
    if (g5 != null && g5 > 5) dividend += 1;
    dividendWhy = `It pays about ${pct(f.divYield, 2)} a year${f.payout != null && f.payout > 100 ? ', more than it earns, which may not last' : ''}.`;
  }

  // Momentum: how the price has done over the past year, and compared to the S&P 500.
  const rel = pick(m, 'priceRelativeToS&P50052Week');
  const retS = f.ret52 == null ? null : step(f.ret52, [40, 20, 8, 0, -15], [6, 5, 4, 3, 2, 1]);
  const relS = rel == null ? null : step(rel, [20, 8, 0, -10], [6, 5, 4, 2, 1]);
  const momentum = avg([retS, relS]);
  const momentumWhy = f.ret52 == null ? 'Not enough price history.' : `The price is ${f.ret52 >= 0 ? 'up' : 'down'} ${pct(Math.abs(f.ret52))} over the past year${rel != null ? `, ${rel >= 0 ? 'beating' : 'trailing'} the S&P 500` : ''}.`;

  const rows: [string, string, number | null, string][] = [
    ['value', 'Value', value, valueWhy],
    ['growth', 'Growth', growth, growthWhy],
    ['profits', 'Profits', profits, profitsWhy],
    ['health', 'Health', health, healthWhy],
    ['dividend', 'Dividend', dividend, dividendWhy],
    ['momentum', 'Momentum', momentum, momentumWhy],
  ];
  return rows.map(([key, label, score, why]) => {
    const sc = score == null ? null : half(clamp(score));
    return { key, label, score: sc, grade: grade(sc), why };
  });
}

export function overall(factors: Factor[]) {
  const a = avg(factors.map((f) => f.score));
  if (a == null) return null;
  const best = [...factors].filter((f) => f.score != null).sort((x, y) => y.score! - x.score!);
  return { score: a, best: best[0], worst: best[best.length - 1] };
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

/**
 * A rough "fair value": what the price would be if investors paid the same
 * price-to-profit (P/E) they usually paid for this stock over recent years.
 * Needs a profit and at least 3 years of P/E history.
 */
export function fairValue(d: StockData) {
  const f = figures(d);
  const hist = (d.history?.pe ?? []).map((p) => p.v).filter((v) => v > 0 && v < 300);
  if (d.price == null || f.pe == null || f.pe <= 0 || hist.length < 3) return null;
  const usualPe = median(hist);
  const fair = (d.price * usualPe) / f.pe;
  const ratio = d.price / fair;
  const stars = ratio < 0.7 ? 5 : ratio < 0.85 ? 4 : ratio < 1.15 ? 3 : ratio < 1.4 ? 2 : 1;
  const verdict = ratio < 0.85 ? 'Looks cheap' : ratio > 1.15 ? 'Looks pricey' : 'About fair';
  return { fair, low: fair * 0.85, high: fair * 1.15, ratio, usualPe, years: hist.length, stars, verdict };
}

export type Perf = { label: string; ret: number | null; vsSp: number | null };

/** Price change over several periods, plus how far ahead of or behind the S&P 500 it was. */
export function performance(d: StockData): Perf[] {
  const m = d.metrics;
  return [
    { label: '1 week', ret: pick(m, '5DayPriceReturnDaily'), vsSp: null },
    { label: '1 month', ret: pick(m, 'monthToDatePriceReturnDaily'), vsSp: pick(m, 'priceRelativeToS&P5004Week') },
    { label: '3 months', ret: pick(m, '13WeekPriceReturnDaily'), vsSp: pick(m, 'priceRelativeToS&P50013Week') },
    { label: '6 months', ret: pick(m, '26WeekPriceReturnDaily'), vsSp: pick(m, 'priceRelativeToS&P50026Week') },
    { label: 'This year', ret: pick(m, 'yearToDatePriceReturnDaily'), vsSp: pick(m, 'priceRelativeToS&P500Ytd') },
    { label: '1 year', ret: pick(m, '52WeekPriceReturnDaily'), vsSp: pick(m, 'priceRelativeToS&P50052Week') },
  ];
}
