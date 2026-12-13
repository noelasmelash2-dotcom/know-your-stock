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

## Before launching as a paid app

- **Data license:** Finnhub's free plan is for personal, non-commercial use. A paid app needs a commercial data license.
- **Hosting:** Vercel's free Hobby plan is for non-commercial sites. If the site ever makes money, move to a paid plan. Native builds also need the API routes hosted online (for example with EAS Hosting), with `origin` set in the `expo-router` plugin in `app.json`.
- **Store accounts:** an Apple Developer Program membership and a Google Play developer account.
- **Subscriptions:** these have to use Apple and Google in-app purchases.
- **Disclaimers:** keep the app educational. It is not financial advice.
