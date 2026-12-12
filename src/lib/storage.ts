// Tiny key-value store. Uses the browser's localStorage on the website; on
// native it does nothing for now (add expo-sqlite/kv-store if store apps return).
const ls = (): Storage | null => {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
};

export function load<T>(key: string, fallback: T): T {
  try { const v = ls()?.getItem(key); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
}

export function save(key: string, value: unknown) {
  try { ls()?.setItem(key, JSON.stringify(value)); } catch { /* storage full or blocked */ }
}

export type Recent = { symbol: string; name: string };
const RECENT_KEY = 'kys.recent';

export const getRecent = () => load<Recent[]>(RECENT_KEY, []);
export function addRecent(r: Recent) {
  save(RECENT_KEY, [r, ...getRecent().filter((x) => x.symbol !== r.symbol)].slice(0, 8));
}
export const clearRecent = () => save(RECENT_KEY, []);
