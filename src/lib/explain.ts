// Turns live Finnhub numbers into plain-English content for each level.
// Pure functions: no network, safe to unit test.
import type { StockData } from './types';

export type Read = 'good' | 'neutral' | 'watch';
export type Row = { label: string; value: string; meaning: string; read?: Read };

const pick = (m: Record<string, number>, ...keys: string[]) => {
  for (const k of keys) if (Number.isFinite(m[k])) return m[k];
  return null;
};

export function figures(d: StockData) {
  const m = d.metrics;
  return {
    pe: pick(m, 'peTTM', 'peBasicExclExtraTTM', 'peNormalizedAnnual'),
    ps: pick(m, 'psTTM', 'psAnnual'),
    pb: pick(m, 'pbQuarterly', 'pbAnnual'),
    pfcf: pick(m, 'pfcfShareTTM', 'pfcfShareAnnual'),
    divYield: pick(m, 'dividendYieldIndicatedAnnual', 'currentDividendYieldTTM'),
    payout: pick(m, 'payoutRatioTTM', 'payoutRatioAnnual'),
    grossMargin: pick(m, 'grossMarginTTM', 'grossMarginAnnual'),
    opMargin: pick(m, 'operatingMarginTTM', 'operatingMarginAnnual'),
    netMargin: pick(m, 'netProfitMarginTTM', 'netProfitMarginAnnual'),
    roe: pick(m, 'roeTTM', 'roeRfy'),
    revGrowth: pick(m, 'revenueGrowthTTMYoy', 'revenueGrowthQuarterlyYoy'),
    rev5y: pick(m, 'revenueGrowth5Y'),
    epsGrowth: pick(m, 'epsGrowthTTMYoy', 'epsGrowthQuarterlyYoy'),
    debtEquity: pick(m, 'totalDebt/totalEquityQuarterly', 'totalDebt/totalEquityAnnual'),
    currentRatio: pick(m, 'currentRatioQuarterly', 'currentRatioAnnual'),
    beta: pick(m, 'beta'),
    hi52: pick(m, '52WeekHigh'),
    lo52: pick(m, '52WeekLow'),
    ret52: pick(m, '52WeekPriceReturnDaily'),
  };
}

// ---------- formatting ----------
export const money = (n: number | null, cur = 'USD') =>
  n == null ? '—' : new Intl.NumberFormat('en-US', { style: 'currency', currency: cur, maximumFractionDigits: 2 }).format(n);
export const pct = (n: number | null, digits = 1) => (n == null ? '—' : `${n.toFixed(digits)}%`);
export const num = (n: number | null, digits = 1) => (n == null ? '—' : n.toFixed(digits));
export function bigMoney(millions: number | null, cur = 'USD') {
  if (millions == null) return '—';
  const sym = cur === 'USD' ? '$' : `${cur} `;
  if (millions >= 1e6) return `${sym}${(millions / 1e6).toFixed(2)}T`;
  if (millions >= 1e3) return `${sym}${(millions / 1e3).toFixed(1)}B`;
  return `${sym}${millions.toFixed(0)}M`;
}

export function sizeLabel(capM: number | null) {
  if (capM == null) return { label: 'Unknown size', plain: 'We could not get its size.' };
  if (capM >= 200_000) return { label: 'Mega-cap', plain: 'one of the biggest companies in the world' };
  if (capM >= 10_000) return { label: 'Large-cap', plain: 'a large, well-established company' };
  if (capM >= 2_000) return { label: 'Mid-cap', plain: 'a medium-sized company' };
  if (capM >= 300) return { label: 'Small-cap', plain: 'a small company' };
  return { label: 'Micro-cap', plain: 'a very small company, which can swing a lot' };
}

// ---------- beginner ----------
export function riskScore(d: StockData) {
  const f = figures(d);
  let score = 0; // 0 = calm, higher = bumpier
  const why: string[] = [];
  if (f.beta != null) {
    if (f.beta > 1.4) { score += 2; why.push(`it has tended to move about ${f.beta.toFixed(1)}× as much as the overall market`); }
    else if (f.beta > 1.05) { score += 1; why.push('it moves a bit more than the overall market'); }
    else if (f.beta < 0.8) { why.push('it has usually moved less than the overall market'); }
  }
  const cap = d.marketCapM;
  if (cap != null) {
    if (cap < 2_000) { score += 2; why.push('smaller companies tend to have bigger price swings'); }
    else if (cap < 10_000) score += 1;
  }
  if (f.netMargin != null && f.netMargin < 0) { score += 2; why.push('it is currently losing money'); }
  if (f.debtEquity != null && f.debtEquity > 2) { score += 1; why.push('it carries a lot of debt'); }
  const level = score >= 4 ? 'High' : score >= 2 ? 'Medium' : 'Low';
  const step = level === 'High' ? 3 : level === 'Medium' ? 2 : 1;
  const text =
    level === 'Low'
      ? `It looks steadier than most stocks${why.length ? `, though ${why.join(', and ')}` : ''}.`
      : `It could be bumpy, mainly because ${why.join(', and ') || 'of its size and volatility'}.`;
  return { level, step, why, text };
}

export function beginner(d: StockData) {
  const f = figures(d);
  const size = sizeLabel(d.marketCapM);
  const risk = riskScore(d);
  const profit =
    f.netMargin == null ? null
      : f.netMargin < 0 ? 'It is not making a profit right now. It spends more than it earns.'
      : `It is profitable: it keeps about ${Math.round(f.netMargin)} cents of profit from every $1 of sales.`;
  const dividend =
    f.divYield && f.divYield > 0
      ? `It pays a dividend, a regular cash payment to shareholders. Right now that is about ${pct(f.divYield)} of the share price per year.`
      : 'It does not pay a dividend, so any gain would come from the share price going up.';

  const summary = [
    `${d.name}${d.industry ? ` is in the ${d.industry.toLowerCase()} industry. It` : ''} is ${size.plain}.`,
    profit,
    dividend,
  ].filter(Boolean) as string[];

  const tips: string[] = [];
  if (f.pe != null && f.pe > 40) tips.push('The price is high compared to current profits. Investors expect a lot of future growth, and the price can drop fast if that growth slows.');
  if (f.pe != null && f.pe > 0 && f.pe < 15) tips.push('The price is low compared to profits. That can mean a bargain, or it can mean investors are worried about something.');
  if (f.revGrowth != null && f.revGrowth > 15) tips.push(`Sales grew about ${Math.round(f.revGrowth)}% over the last year. That is fast.`);
  if (f.revGrowth != null && f.revGrowth < 0) tips.push('Sales shrank over the last year. Find out why before buying.');
  if (risk.level === 'High') tips.push('Only put in money you could leave alone for years, even if it falls a lot.');
  tips.push('Buying one stock is riskier than buying a fund that holds many stocks.');

  return {
    summary,
    risk,
    tips: tips.slice(0, 4),
    questions: [
      'Do I understand how this company makes money?',
      'Would I be okay if this fell 30% next year?',
      risk.level === 'Low' ? 'Am I looking for steady, slower growth?' : 'Am I okay with big ups and downs?',
    ],
  };
}

// ---------- intermediate ----------
export function intermediate(d: StockData): Row[] {
  const f = figures(d);
  const rows: Row[] = [
    { label: 'Market cap', value: bigMoney(d.marketCapM, d.currency), meaning: `Total value of all its shares. ${sizeLabel(d.marketCapM).label}.`, read: 'neutral' },
    {
      label: 'P/E ratio', value: f.pe != null && f.pe > 0 ? num(f.pe) : 'n/a',
      meaning: f.pe == null || f.pe <= 0 ? 'No P/E because it has no profit right now.' : `You pay about $${Math.round(f.pe)} for each $1 of yearly profit. The broad US market is often around 20 to 25.`,
      read: f.pe == null || f.pe <= 0 ? 'watch' : f.pe > 40 ? 'watch' : f.pe < 25 ? 'good' : 'neutral',
    },
    {
      label: 'Revenue growth', value: pct(f.revGrowth),
      meaning: 'How much sales changed over the past year.',
      read: f.revGrowth == null ? undefined : f.revGrowth > 10 ? 'good' : f.revGrowth < 0 ? 'watch' : 'neutral',
    },
    {
      label: 'Net profit margin', value: pct(f.netMargin),
      meaning: 'Share of each sales dollar left as profit.',
      read: f.netMargin == null ? undefined : f.netMargin > 15 ? 'good' : f.netMargin < 0 ? 'watch' : 'neutral',
    },
    {
      label: 'Dividend yield', value: f.divYield ? pct(f.divYield, 2) : 'None',
      meaning: 'Yearly cash paid to shareholders, as a share of the price.',
      read: f.divYield && f.divYield > 6 ? 'watch' : 'neutral',
    },
    {
      label: 'Debt to equity', value: num(f.debtEquity, 2),
      meaning: 'Debt compared to what shareholders own. Above 2 is a lot for most industries.',
      read: f.debtEquity == null ? undefined : f.debtEquity > 2 ? 'watch' : f.debtEquity < 0.5 ? 'good' : 'neutral',
    },
    {
      label: 'Beta', value: num(f.beta, 2),
      meaning: '1 means it moves with the market. Higher means bigger swings.',
      read: f.beta == null ? undefined : f.beta > 1.5 ? 'watch' : 'neutral',
    },
  ];
  return rows;
}

export function bullBear(d: StockData) {
  const f = figures(d);
  const bull: string[] = [];
  const bear: string[] = [];
  if (f.revGrowth != null) (f.revGrowth > 10 ? bull : f.revGrowth < 0 ? bear : []).push(`Sales ${f.revGrowth >= 0 ? 'up' : 'down'} ${pct(Math.abs(f.revGrowth))} over the past year`);
  if (f.netMargin != null) (f.netMargin > 15 ? bull : f.netMargin < 0 ? bear : []).push(`Net margin of ${pct(f.netMargin)}`);
  if (f.roe != null) (f.roe > 15 ? bull : f.roe < 0 ? bear : []).push(`Return on equity of ${pct(f.roe)}`);
  if (f.debtEquity != null) (f.debtEquity < 0.5 ? bull : f.debtEquity > 2 ? bear : []).push(`Debt to equity of ${num(f.debtEquity, 2)}`);
  if (f.pe != null && f.pe > 0) (f.pe < 15 ? bull : f.pe > 40 ? bear : []).push(`P/E of ${num(f.pe)}`);
  if (f.divYield && f.divYield > 2) bull.push(`Pays a ${pct(f.divYield, 2)} dividend`);
  if (f.ret52 != null) (f.ret52 > 0 ? bull : bear).push(`Share price ${f.ret52 >= 0 ? 'up' : 'down'} ${pct(Math.abs(f.ret52))} over 52 weeks`);
  return { bull, bear };
}

// ---------- advanced ----------
export function advanced(d: StockData) {
  const f = figures(d);
  return [
    { title: 'Valuation', rows: [
      { label: 'P/E (TTM)', value: num(f.pe), meaning: 'Price over trailing 12-month earnings per share' },
      { label: 'Price / sales', value: num(f.ps), meaning: 'Useful when earnings are negative or volatile' },
      { label: 'Price / book', value: num(f.pb), meaning: 'Price over net assets per share' },
      { label: 'Price / free cash flow', value: num(f.pfcf), meaning: 'Cash-based check on the P/E' },
    ] },
    { title: 'Profitability', rows: [
      { label: 'Gross margin', value: pct(f.grossMargin), meaning: 'Pricing power and cost of goods' },
      { label: 'Operating margin', value: pct(f.opMargin), meaning: 'Profit from the core business' },
      { label: 'Net margin', value: pct(f.netMargin), meaning: 'After interest and taxes' },
      { label: 'Return on equity', value: pct(f.roe), meaning: 'Profit per dollar of shareholder equity' },
    ] },
    { title: 'Growth', rows: [
      { label: 'Revenue, 1 yr', value: pct(f.revGrowth), meaning: 'Trailing twelve months vs the year before' },
      { label: 'Revenue, 5 yr avg', value: pct(f.rev5y), meaning: 'Compound annual growth' },
      { label: 'EPS, 1 yr', value: pct(f.epsGrowth), meaning: 'Earnings per share growth' },
    ] },
    { title: 'Balance sheet and income', rows: [
      { label: 'Debt / equity', value: num(f.debtEquity, 2), meaning: 'Leverage' },
      { label: 'Current ratio', value: num(f.currentRatio, 2), meaning: 'Short-term assets over short-term debts; under 1 can be tight' },
      { label: 'Payout ratio', value: pct(f.payout), meaning: 'Share of earnings paid as dividends' },
    ] },
  ] as { title: string; rows: Row[] }[];
}

export function whatToCheck(d: StockData) {
  const f = figures(d);
  const list = ['Read the latest 10-K risk factors section', 'Compare these ratios with 2 or 3 direct competitors'];
  if (f.pe != null && f.pe > 40) list.push('Check whether forward earnings estimates justify the multiple');
  if (f.netMargin != null && f.netMargin < 0) list.push('Check cash on hand vs yearly cash burn');
  if (f.payout != null && f.payout > 80) list.push('Check that free cash flow covers the dividend');
  if (f.debtEquity != null && f.debtEquity > 2) list.push('Check debt maturities and interest coverage');
  return list;
}

// ---------- funds (ETFs) ----------
export function etfBeginner(d: StockData, blurb?: string) {
  const f = figures(d);
  const risk = riskScore({ ...d, marketCapM: null }); // fund size says little about risk
  const summary = [
    `${d.name} is an ETF: a fund that holds many investments at once. One share gives you a small slice of all of them.`,
    blurb ? `What's inside: ${blurb.charAt(0).toLowerCase()}${blurb.slice(1)}.` : null,
    'Because it is spread across many companies, one bad company usually hurts it far less than it would hurt a single stock.',
    f.divYield && f.divYield > 0
      ? `It passes on dividends from the companies it holds, about ${pct(f.divYield)} of the price per year right now.`
      : null,
  ].filter(Boolean) as string[];
  return {
    summary,
    risk,
    tips: [
      'Check the expense ratio: the yearly fee, taken automatically. Big index funds often charge under 0.1%.',
      'Look at what it holds. Two funds with different names can own mostly the same companies.',
      'Funds still go down when the market goes down. Spreading out lowers risk, it does not remove it.',
    ],
  };
}

export function etfRows(d: StockData): Row[] {
  const f = figures(d);
  return [
    { label: '1-year price change', value: pct(f.ret52), meaning: 'How much the price moved over the past 52 weeks. Past moves do not predict future ones.', read: f.ret52 == null ? undefined : f.ret52 >= 0 ? 'good' : 'watch' },
    { label: 'Dividend yield', value: f.divYield ? pct(f.divYield, 2) : 'None', meaning: 'Yearly cash paid out, as a share of the price.', read: 'neutral' },
    { label: 'Beta', value: num(f.beta, 2), meaning: '1 means it moves with the market. Higher means bigger swings.', read: f.beta == null ? undefined : f.beta > 1.3 ? 'watch' : 'neutral' },
    { label: '52-week high', value: f.hi52 == null ? '—' : money(f.hi52, d.currency), meaning: 'Highest price in the past year.' },
    { label: '52-week low', value: f.lo52 == null ? '—' : money(f.lo52, d.currency), meaning: 'Lowest price in the past year.' },
  ];
}

export const ETF_CHECKLIST = [
  'Expense ratio (yearly fee): lower is better for similar funds',
  'Top 10 holdings and how much of the fund they make up',
  'Number of holdings: more means more spread out',
  'Fund size and trading volume: bigger funds are easier to buy and sell',
  'How closely it has tracked its index over time',
];
