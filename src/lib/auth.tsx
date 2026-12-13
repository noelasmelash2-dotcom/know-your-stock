// Accounts and saved watchlists, through Supabase.
// Needs EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY. The anon key
// is safe to ship in the site: row-level security in supabase/schema.sql makes
// sure each person can only read and change their own watchlist.
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

let client: SupabaseClient | null = null;
function supabase() {
  if (!url || !key) return null;
  if (!client) {
    const browser = typeof window !== 'undefined';
    client = createClient(url, key, {
      auth: { persistSession: browser, autoRefreshToken: browser, detectSessionInUrl: browser },
    });
  }
  return client;
}

export type WatchItem = { symbol: string; name: string };

type Ctx = {
  enabled: boolean;
  ready: boolean;
  email: string | null;
  watchlist: WatchItem[];
  signUp: (email: string, password: string) => Promise<string | null>;
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  isSaved: (symbol: string) => boolean;
  toggleSaved: (item: WatchItem) => Promise<void>;
};

const AuthCtx = createContext<Ctx | null>(null);

const friendly = (msg: string) => {
  if (/invalid login/i.test(msg)) return 'That email and password don\'t match an account.';
  if (/already registered/i.test(msg)) return 'There\'s already an account with that email. Try logging in.';
  if (/password should be/i.test(msg)) return 'Pick a password with at least 6 characters.';
  if (/email not confirmed/i.test(msg)) return 'Check your inbox and tap the confirmation link first.';
  return msg;
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const sb = supabase();
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!sb);
  const [watchlist, setWatchlist] = useState<WatchItem[]>([]);

  useEffect(() => {
    if (!sb) return;
    sb.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [sb]);

  const userId = session?.user.id;
  const loadWatchlist = useCallback(async () => {
    if (!sb || !userId) { setWatchlist([]); return; }
    const { data } = await sb.from('watchlist').select('symbol, name').order('created_at', { ascending: false });
    setWatchlist((data as WatchItem[] | null) ?? []);
  }, [sb, userId]);
  useEffect(() => { loadWatchlist(); }, [loadWatchlist]);

  const value = useMemo<Ctx>(() => ({
    enabled: !!sb,
    ready,
    email: session?.user.email ?? null,
    watchlist,
    async signUp(email, password) {
      if (!sb) return 'Accounts are not set up yet.';
      const { data, error } = await sb.auth.signUp({ email, password });
      if (error) return friendly(error.message);
      return data.session ? null : 'Almost done: check your inbox and tap the link to confirm your email.';
    },
    async signIn(email, password) {
      if (!sb) return 'Accounts are not set up yet.';
      const { error } = await sb.auth.signInWithPassword({ email, password });
      return error ? friendly(error.message) : null;
    },
    async signOut() { await sb?.auth.signOut(); },
    isSaved: (symbol) => watchlist.some((w) => w.symbol === symbol),
    async toggleSaved(item) {
      if (!sb || !userId) return;
      const saved = watchlist.some((w) => w.symbol === item.symbol);
      // Update the screen first so the star feels instant, then sync.
      setWatchlist((l) => (saved ? l.filter((w) => w.symbol !== item.symbol) : [item, ...l]));
      const { error } = saved
        ? await sb.from('watchlist').delete().eq('symbol', item.symbol)
        : await sb.from('watchlist').insert({ user_id: userId, symbol: item.symbol, name: item.name });
      if (error) loadWatchlist();
    },
  }), [sb, ready, session, watchlist, userId, loadWatchlist]);

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const v = useContext(AuthCtx);
  if (!v) throw new Error('useAuth must be used inside AuthProvider');
  return v;
}
