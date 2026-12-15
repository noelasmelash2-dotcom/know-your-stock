# Know Your Stock

Search any listed stock and get it explained at a beginner, intermediate or advanced level, with live prices. One Expo codebase runs as an iPhone app, an Android app and a website.

## Run it on your computer

You need [Node.js](https://nodejs.org) (version 20 or newer).

1. Get the code and install it:
   ```sh
   git clone https://github.com/<your-username>/know-your-stock.git
   cd know-your-stock
   npm install
   ```
2. Add your Finnhub key. Copy `.env.example` to a new file named `.env` and paste your key after `FINNHUB_API_KEY=`. The `.env` file is ignored by git, so your key never gets uploaded.
3. Start it:
   ```sh
   npx expo start
   ```
   - Press `w` to open the website in your browser.
   - To try it on your phone, install **Expo Go** from the App Store or Play Store and scan the QR code. Your phone needs to be on the same Wi‑Fi as your computer.

## Put it online (Vercel, free)

1. Go to [vercel.com/signup](https://vercel.com/signup) and sign up with your GitHub account.
2. Click **Add New → Project** and import `know-your-stock`.
3. Leave the build settings as they are. `vercel.json` already sets them.
4. Open **Environment Variables**, add `FINNHUB_API_KEY`, and paste your key as the value.
5. Click **Deploy**. Vercel gives you a link like `know-your-stock.vercel.app`, and every push to `main` updates the site.

## Turn on accounts (Supabase, free)

Sign up, log in and saved watchlists use [Supabase](https://supabase.com). Until it's set up, the site works without accounts and hides the login button.

1. Create a free account at [supabase.com](https://supabase.com) and click **New project**.
2. Open **SQL Editor → New query**, paste everything in `supabase/schema.sql`, and click **Run**.
3. Open **Project Settings → API** and copy the **Project URL** and the **anon public** key.
4. In Vercel, open **Settings → Environment Variables** and add `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`, then redeploy.
5. In Supabase, under **Authentication → URL Configuration**, set **Site URL** to your Vercel link so confirmation emails point to your site.

## How it's built

- `src/app/` holds the screens (Expo Router): search on `index.tsx`, stock detail on `stock/[symbol].tsx`.
- `src/app/api/` holds server routes. They are the only code that talks to the data provider, so the API key stays on the server and never ships inside the app.
- `src/lib/finnhub.ts` is the data provider. Switching providers later (for a commercial data license) only means changing this file and the two API routes.
- `src/app/api/about+api.ts` fetches a short company description from Wikipedia (free, CC BY-SA; the page links back as required).
- `src/lib/explain.ts` turns the numbers into plain-English explanations for each level.

## Where the ideas came from

Features modeled on what popular stock research sites do well, rebuilt from scratch on free Finnhub data with simple rules anyone can read in `src/lib/scores.ts`:

| Feature | Idea from | Where in the app |
| --- | --- | --- |
| Scorecard shape (Value, Growth, Profits, Health, Dividend, Momentum) | Simply Wall St "Snowflake" | Stock page, all levels |
| A+ to F letter grade for each factor | Seeking Alpha factor grades | Stock page scorecard |
| "Is the price fair?" estimate with 1 to 5 stars and cheap/fair/pricey bar | Morningstar fair value and star rating | Stock page, all levels |
| Next earnings date with analysts' estimate | Yahoo Finance, Seeking Alpha | Stock page |
| Price moves over 1 week to 1 year, vs the S&P 500 | Yahoo Finance and TradingView performance views | Stock page |
| Similar companies, with a Compare button | Yahoo Finance "People also watch", Morningstar competitors | Stock page |
| Profit per share over the years (bar chart) | Yahoo Finance / Stock Analysis financials | Intermediate and Advanced |
| Sector heat map | TradingView and Finviz heat maps | Homepage |

These are our own rough estimates, not the ratings of those companies.

Layout ideas, also taken only from what those apps do well (no ads, no paywalls, no autoplay video, no clutter):

| Layout change | Idea from |
| --- | --- |
| Big live price, then a clean line chart with 1D, 1W, 1M, 3M, 1Y, 5Y buttons; drag or hover to read past prices; green when up, red when down | Robinhood |
| Key statistics grid right under the chart (previous close, open, day and 52-week range, market cap, P/E, dividend, beta, next earnings) | Yahoo Finance |
| Jump-to buttons for each section | Stock Analysis |
| Rewards and risks summary near the top | Simply Wall St |
| Ticker and price stay in the top bar while scrolling | Robinhood, Yahoo Finance |
| Grey placeholder shapes while loading instead of a spinner | All five |

## Speed

- Answers are kept in memory and in the browser tab (sessionStorage), so revisiting a stock is instant.
- A stock starts loading when you hover over it or start tapping it, and the top search result loads while you type.
- The same request made twice at once is only sent once.
- The server and Vercel's CDN cache Finnhub answers, so popular stocks load from cache.
- The stock price refreshes every 30 seconds and the 1D chart every minute while the page is open.

The price chart uses Yahoo Finance's public chart endpoint, because Finnhub's free plan has no price history. It is unofficial: fine for a free personal project, but use a licensed provider before any commercial launch. If it fails, the chart hides itself.

Local testing without a real key: set `FINNHUB_BASE_URL` and `CHART_BASE_URL` to a mock server.


## Before launching as a paid app

- **Data license:** Finnhub's free plan is for personal, non-commercial use. A paid app needs a commercial data license.
- **Hosting:** Vercel's free Hobby plan is for non-commercial sites. If the site ever makes money, move to a paid plan. Native builds also need the API routes hosted online (for example with EAS Hosting), with `origin` set in the `expo-router` plugin in `app.json`.
- **Store accounts:** an Apple Developer Program membership and a Google Play developer account.
- **Subscriptions:** these have to use Apple and Google in-app purchases.
- **Disclaimers:** keep the app educational. It is not financial advice.

## Growth features

| Feature | Where | Needs setup? |
| --- | --- | --- |
| Save to Home Screen | `public/manifest.json`, icons in `public/`, `InstallPrompt` on the homepage | No |
| Tap any term for a plain-English meaning | `src/lib/terms.ts`, `TermLabel`/`TermBox` in `ui.tsx`, key stats grid | No |
| Watchlist without an account | `src/lib/watchlist.ts` (this browser; the account's list when logged in), homepage "Your watchlist" | No |
| Weekly "what changed" email | `src/lib/digest.ts`, `src/app/api/digest/*`, `src/app/api/cron/weekly+api.ts`, cron in `vercel.json` (Mondays 13:00 UTC) | Yes, see below |
| Share card for TikTok/Instagram | `src/lib/shareCard.ts`, `ShareButton` on the stock page (1080×1350 image) | No |
| Stock of the day, with a streak | `src/components/DailyLesson.tsx` (streak kept in this browser) | No |
| Visitor counts | `@vercel/analytics` in `_layout.tsx` | Turn on Web Analytics in the Vercel project |

### Turning on the weekly email

1. Supabase (free): create a project, open SQL Editor, paste `supabase/schema.sql`, Run.
2. Resend (free up to 3,000 emails a month): add and verify your own domain, then create an API key.
   Until a domain is verified Resend only delivers to your own address.
3. In Vercel → Settings → Environment Variables add `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`,
   `RESEND_API_KEY`, `EMAIL_FROM` (like `Know Your Stock <hello@yourdomain.com>`) and `CRON_SECRET`
   (any long random text). Redeploy.

The sign-up form only appears once all of these are set. Sign-ups are double opt-in and every email has an unsubscribe link.
