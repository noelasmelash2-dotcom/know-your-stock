// Hand-picked lists for the Browse page. Well-known names so beginners have a
// place to start; search still covers every listed stock and fund.
export type Pick = { symbol: string; name: string; blurb: string };
export type Group = { title: string; about: string; items: Pick[] };

export const STOCK_GROUPS: Group[] = [
  { title: 'Technology', about: 'Software, chips, phones and the internet.', items: [
    { symbol: 'AAPL', name: 'Apple', blurb: 'iPhone, Mac and App Store' },
    { symbol: 'MSFT', name: 'Microsoft', blurb: 'Windows, Office and Azure cloud' },
    { symbol: 'NVDA', name: 'Nvidia', blurb: 'Chips that power AI and gaming' },
    { symbol: 'GOOGL', name: 'Alphabet', blurb: 'Google Search, YouTube and Android' },
    { symbol: 'META', name: 'Meta Platforms', blurb: 'Facebook, Instagram and WhatsApp' },
  ] },
  { title: 'Shopping and everyday brands', about: 'Companies that sell the things people buy every week.', items: [
    { symbol: 'AMZN', name: 'Amazon', blurb: 'Online shopping and AWS cloud' },
    { symbol: 'COST', name: 'Costco', blurb: 'Membership warehouse stores' },
    { symbol: 'KO', name: 'Coca-Cola', blurb: 'Soft drinks sold worldwide' },
    { symbol: 'MCD', name: "McDonald's", blurb: 'The largest fast-food chain' },
    { symbol: 'NKE', name: 'Nike', blurb: 'Sneakers and sportswear' },
  ] },
  { title: 'Health', about: 'Drug makers, insurers and medical companies.', items: [
    { symbol: 'LLY', name: 'Eli Lilly', blurb: 'Medicines, including weight-loss drugs' },
    { symbol: 'JNJ', name: 'Johnson & Johnson', blurb: 'Medicines and medical devices' },
    { symbol: 'UNH', name: 'UnitedHealth', blurb: 'The biggest US health insurer' },
    { symbol: 'PFE', name: 'Pfizer', blurb: 'Vaccines and medicines' },
  ] },
  { title: 'Banks and payments', about: 'Where money is stored, lent and moved.', items: [
    { symbol: 'JPM', name: 'JPMorgan Chase', blurb: 'The largest US bank' },
    { symbol: 'V', name: 'Visa', blurb: 'Card payment network' },
    { symbol: 'MA', name: 'Mastercard', blurb: 'Card payment network' },
    { symbol: 'BRK.B', name: 'Berkshire Hathaway', blurb: "Warren Buffett's company" },
  ] },
  { title: 'Energy and industry', about: 'Oil, power, machines and factories.', items: [
    { symbol: 'XOM', name: 'ExxonMobil', blurb: 'Oil and gas' },
    { symbol: 'CVX', name: 'Chevron', blurb: 'Oil and gas' },
    { symbol: 'CAT', name: 'Caterpillar', blurb: 'Construction and mining machines' },
    { symbol: 'GE', name: 'GE Aerospace', blurb: 'Jet engines' },
  ] },
  { title: 'Cars and travel', about: 'Getting people and things from place to place.', items: [
    { symbol: 'TSLA', name: 'Tesla', blurb: 'Electric cars and batteries' },
    { symbol: 'F', name: 'Ford', blurb: 'Trucks and cars' },
    { symbol: 'UBER', name: 'Uber', blurb: 'Rides and food delivery' },
    { symbol: 'DAL', name: 'Delta Air Lines', blurb: 'Airline' },
  ] },
];

export const ETF_GROUPS: Group[] = [
  { title: 'S&P 500 funds', about: 'Own a slice of the 500 biggest US companies in one purchase.', items: [
    { symbol: 'VOO', name: 'Vanguard S&P 500 ETF', blurb: 'Very low fees, very popular' },
    { symbol: 'SPY', name: 'SPDR S&P 500 ETF', blurb: 'The oldest and most traded ETF' },
    { symbol: 'IVV', name: 'iShares Core S&P 500 ETF', blurb: 'Low-fee alternative to VOO' },
  ] },
  { title: 'Whole US market', about: 'Thousands of US companies, big and small.', items: [
    { symbol: 'VTI', name: 'Vanguard Total Stock Market ETF', blurb: 'Nearly every US stock' },
    { symbol: 'ITOT', name: 'iShares Core S&P Total US Stock Market ETF', blurb: 'Similar to VTI' },
  ] },
  { title: 'Tech and growth', about: 'Heavier on fast-growing tech companies. Bigger swings.', items: [
    { symbol: 'QQQ', name: 'Invesco QQQ Trust', blurb: 'The 100 biggest Nasdaq companies' },
    { symbol: 'VGT', name: 'Vanguard Information Technology ETF', blurb: 'US tech companies only' },
  ] },
  { title: 'Dividend funds', about: 'Companies that pay regular cash to shareholders.', items: [
    { symbol: 'SCHD', name: 'Schwab US Dividend Equity ETF', blurb: 'Steady dividend payers' },
    { symbol: 'VYM', name: 'Vanguard High Dividend Yield ETF', blurb: 'Higher-yield US stocks' },
  ] },
  { title: 'Outside the US', about: 'Companies in Europe, Asia and emerging markets.', items: [
    { symbol: 'VXUS', name: 'Vanguard Total International Stock ETF', blurb: 'Everything outside the US' },
    { symbol: 'VEA', name: 'Vanguard Developed Markets ETF', blurb: 'Europe, Japan, Canada and more' },
    { symbol: 'VWO', name: 'Vanguard Emerging Markets ETF', blurb: 'China, India, Brazil and more' },
  ] },
  { title: 'Bonds', about: 'Loans to governments and companies. Usually calmer than stocks.', items: [
    { symbol: 'BND', name: 'Vanguard Total Bond Market ETF', blurb: 'Broad US bonds' },
    { symbol: 'AGG', name: 'iShares Core US Aggregate Bond ETF', blurb: 'Broad US bonds' },
  ] },
];

const ETF_INDEX = new Map(ETF_GROUPS.flatMap((g) => g.items.map((i) => [i.symbol, { ...i, group: g.title }] as const)));
export const knownEtf = (symbol: string) => ETF_INDEX.get(symbol.toUpperCase());
