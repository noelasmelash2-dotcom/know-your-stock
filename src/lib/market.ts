// Funds shown on the homepage. Index levels themselves (like ^GSPC) aren't on
// the free data plan, so each index is shown through a popular fund that tracks it.
export const MARKET_FUNDS = [
  { symbol: 'SPY', name: 'S&P 500', blurb: 'The 500 biggest US companies' },
  { symbol: 'VOO', name: 'Vanguard S&P 500', blurb: 'A popular low-cost S&P 500 fund' },
  { symbol: 'QQQ', name: 'Nasdaq 100', blurb: 'The 100 biggest tech-heavy Nasdaq stocks' },
  { symbol: 'DIA', name: 'Dow Jones', blurb: '30 large, well-known US companies' },
  { symbol: 'VTI', name: 'Total US market', blurb: 'Almost every US stock in one fund' },
  { symbol: 'IWM', name: 'Russell 2000', blurb: 'About 2,000 smaller US companies' },
];

export function marketMood(changes: (number | null)[]) {
  const known = changes.filter((c): c is number => c != null);
  if (!known.length) return null;
  const up = known.filter((c) => c > 0).length;
  const avg = known.reduce((a, b) => a + b, 0) / known.length;
  const size = Math.abs(avg) < 0.3 ? 'barely moving' : Math.abs(avg) < 1 ? (avg > 0 ? 'up a little' : 'down a little') : avg > 0 ? 'up a lot' : 'down a lot';
  return `The market is ${size} today. ${up} of ${known.length} of these funds are up.`;
}

// Sector funds for the heat map: one popular fund per part of the economy.
export const SECTORS = [
  { symbol: 'XLK', name: 'Technology' },
  { symbol: 'XLC', name: 'Communication' },
  { symbol: 'XLY', name: 'Shopping & cars' },
  { symbol: 'XLP', name: 'Everyday goods' },
  { symbol: 'XLV', name: 'Health care' },
  { symbol: 'XLF', name: 'Banks & finance' },
  { symbol: 'XLI', name: 'Industrials' },
  { symbol: 'XLE', name: 'Energy' },
  { symbol: 'XLB', name: 'Materials' },
  { symbol: 'XLU', name: 'Utilities' },
  { symbol: 'XLRE', name: 'Real estate' },
];
