// One watchlist for everyone. Without an account it lives in this browser
// (localStorage); when someone is logged in it uses their Supabase watchlist.
import { useSyncExternalStore } from 'react';
import { useAuth, type WatchItem } from '@/lib/auth';
import { load, save } from '@/lib/storage';

const KEY = 'kys.watch';
const EMPTY: WatchItem[] = [];
const listeners = new Set<() => void>();
let cache: WatchItem[] | null = null;

const read = () => (cache ??= load<WatchItem[]>(KEY, EMPTY));
function write(next: WatchItem[]) {
  cache = next.slice(0, 30);
  save(KEY, cache);
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) { cache = null; l(); } };
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage);
  return () => { listeners.delete(l); if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage); };
};

export function useWatchlist() {
  const auth = useAuth();
  const local = useSyncExternalStore(subscribe, read, () => EMPTY);
  const signedIn = auth.enabled && !!auth.email;
  const list = signedIn ? auth.watchlist : local;
  return {
    list,
    signedIn,
    isSaved: (symbol: string) => list.some((w) => w.symbol === symbol),
    toggle: async (item: WatchItem) => {
      if (signedIn) return auth.toggleSaved(item);
      const cur = read();
      write(cur.some((w) => w.symbol === item.symbol) ? cur.filter((w) => w.symbol !== item.symbol) : [item, ...cur]);
    },
  };
}
