// Homepage "Your watchlist": live price and today's move for each saved stock,
// plus the weekly "what changed" email sign-up.
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Heading, s } from '@/components/ui';
import { getStock, prefetchStock } from '@/lib/api';
import { money, pct } from '@/lib/explain';
import { useColors } from '@/lib/theme';
import { useWatchlist } from '@/lib/watchlist';

type Quote = { price: number | null; changePct: number | null; currency?: string };

export function Watchlist() {
  const c = useColors();
  const w = useWatchlist();
  const [quotes, setQuotes] = useState<Record<string, Quote>>({});
  const symbols = w.list.map((x) => x.symbol).join(',');

  useEffect(() => {
    if (!symbols) return;
    let live = true;
    const loadAll = () => symbols.split(',').forEach((sym) =>
      getStock(sym).then((d) => live && setQuotes((q) => ({ ...q, [sym]: { price: d.price, changePct: d.changePct, currency: d.currency } }))).catch(() => {}));
    loadAll();
    const t = setInterval(loadAll, 60_000);
    return () => { live = false; clearInterval(t); };
  }, [symbols]);

  if (!w.list.length) {
    return (
      <View>
        <Heading>Your watchlist</Heading>
        <Text style={[s.small, { color: c.mute }]}>Tap ☆ Save on any stock to keep an eye on it here. No account needed.</Text>
      </View>
    );
  }

  return (
    <View>
      <Heading>Your watchlist</Heading>
      <View style={{ borderWidth: 1, borderColor: c.line, borderRadius: 12, backgroundColor: c.card }}>
        {w.list.map((item, i) => {
          const q = quotes[item.symbol];
          const up = (q?.changePct ?? 0) >= 0;
          return (
            <Pressable
              key={item.symbol}
              onHoverIn={() => prefetchStock(item.symbol)} onPressIn={() => prefetchStock(item.symbol)}
              onPress={() => router.push({ pathname: '/stock/[symbol]', params: { symbol: item.symbol } })}
              accessibilityRole="link"
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, minHeight: 56, borderTopWidth: i ? 1 : 0, borderColor: c.line, opacity: pressed ? 0.6 : 1 })}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '800', color: c.ink }}>{item.symbol}</Text>
                <Text style={[s.small, { color: c.mute }]} numberOfLines={1}>{item.name}</Text>
              </View>
              <Text style={{ fontSize: 16, fontWeight: '700', color: c.ink }}>{q ? money(q.price, q.currency) : '…'}</Text>
              <Text style={{ minWidth: 70, textAlign: 'right', fontWeight: '700', color: q?.changePct == null ? c.mute : up ? c.up : c.down }}>
                {q?.changePct == null ? '' : `${up ? '+' : ''}${pct(q.changePct, 2)}`}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <WeeklyEmail symbols={w.list.map((x) => x.symbol)} />
    </View>
  );
}

function WeeklyEmail({ symbols }: { symbols: string[] }) {
  const c = useColors();
  const [enabled, setEnabled] = useState(false);
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch('/api/digest/status').then((r) => r.json()).then((d: { enabled?: boolean }) => setEnabled(!!d.enabled)).catch(() => {});
  }, []);
  if (!enabled) return null;

  const send = async () => {
    if (busy) return;
    setBusy(true); setMsg('');
    try {
      const r = await fetch('/api/digest/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, symbols }) });
      const d = (await r.json().catch(() => ({}))) as { status?: string; error?: string };
      setMsg(
        d.status === 'confirm_sent' ? 'Check your inbox and tap the link to confirm.'
        : d.status === 'updated' ? 'Done. Your weekly email now covers these stocks.'
        : d.error === 'bad_email' ? 'That email address doesn\'t look right.'
        : d.error === 'rate_limited' ? 'Too many tries. Please wait a bit.'
        : 'Something went wrong. Please try again later.');
    } finally { setBusy(false); }
  };

  return (
    <View style={{ marginTop: 12, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: c.line, gap: 8 }}>
      <Text style={{ fontSize: 16, fontWeight: '800', color: c.ink }}>Get a weekly "what changed" email</Text>
      <Text style={[s.small, { color: c.mute }]}>Every Monday: how your stocks moved, any grade changes, and earnings coming up. Free, and you can stop any time.</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput
          value={email} onChangeText={setEmail} placeholder="you@example.com" placeholderTextColor={c.mute}
          inputMode="email" autoCapitalize="none" autoCorrect={false} accessibilityLabel="Email address"
          onSubmitEditing={send}
          style={{ flex: 1, minHeight: 44, borderWidth: 1, borderColor: c.line, borderRadius: 10, paddingHorizontal: 12, color: c.ink, backgroundColor: c.card }}
        />
        <Pressable onPress={send} accessibilityRole="button" disabled={busy}
          style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 16, borderRadius: 10, justifyContent: 'center', backgroundColor: c.accent, opacity: pressed || busy ? 0.7 : 1 })}>
          <Text style={[s.label, { color: c.onAccent }]}>{busy ? 'Sending…' : 'Sign me up'}</Text>
        </Pressable>
      </View>
      {msg ? <Text style={[s.small, { color: c.ink }]}>{msg}</Text> : null}
    </View>
  );
}
