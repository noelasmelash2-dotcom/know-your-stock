import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { Heading, s } from '@/components/ui';
import { getMarket } from '@/lib/api';
import { money, pct } from '@/lib/explain';
import { MARKET_FUNDS, marketMood } from '@/lib/market';
import { useColors } from '@/lib/theme';
import type { MarketData } from '@/lib/types';

export function MarketToday() {
  const c = useColors();
  const { width } = useWindowDimensions();
  const cols = width >= 700 ? 3 : 2;
  const [m, setM] = useState<MarketData | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    const load = () => getMarket().then((d) => live && (setM(d), setFailed(false))).catch(() => live && setFailed(true));
    load();
    const t = setInterval(load, 60_000); // refresh every minute while the page is open
    return () => { live = false; clearInterval(t); };
  }, []);

  const funds = m?.funds ?? MARKET_FUNDS.map((f) => ({ ...f, price: null, change: null, changePct: null, time: null }));
  const mood = m ? marketMood(m.funds.map((f) => f.changePct)) : null;
  const latest = m?.funds.reduce((t, f) => Math.max(t, f.time ?? 0), 0);

  return (
    <View>
      <Heading>The market today</Heading>
      {mood ? <Text style={[s.body, { color: c.ink, marginBottom: 12 }]}>{mood}</Text> : null}
      {failed && !m ? <Text style={[s.small, { color: c.mute, marginBottom: 12 }]}>Market numbers aren't available right now.</Text> : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 }}>
        {funds.map((f) => {
          const up = (f.changePct ?? 0) >= 0;
          const tone = f.changePct == null ? c.mute : up ? c.up : c.down;
          return (
            <View key={f.symbol} style={{ width: `${100 / cols}%`, padding: 5 }}>
              <Pressable
                onPress={() => router.push({ pathname: '/stock/[symbol]', params: { symbol: f.symbol } })}
                accessibilityRole="button"
                accessibilityLabel={`${f.name}, ${f.symbol}, ${f.changePct == null ? 'no data' : `${up ? 'up' : 'down'} ${pct(Math.abs(f.changePct), 2)}`}`}
                style={({ pressed }) => ({
                  borderRadius: 12, borderWidth: 1, borderColor: c.line, backgroundColor: c.card,
                  padding: 14, gap: 2, minHeight: 128, opacity: pressed ? 0.7 : 1,
                })}
              >
                <Text style={[s.label, { color: c.ink }]} numberOfLines={1}>{f.name}</Text>
                <Text style={[s.small, { color: c.mute }]}>{f.symbol}</Text>
                <Text style={{ fontSize: 22, fontWeight: '800', color: c.ink, marginTop: 6 }}>{f.price == null ? '—' : money(f.price)}</Text>
                <Text style={{ fontSize: 15, fontWeight: '700', color: tone }}>
                  {f.changePct == null ? ' ' : `${up ? '▲' : '▼'} ${pct(Math.abs(f.changePct), 2)}`}
                </Text>
                {cols === 3 ? <Text style={[s.small, { color: c.mute, marginTop: 4 }]} numberOfLines={2}>{f.blurb}</Text> : null}
              </Pressable>
            </View>
          );
        })}
      </View>
      <Text style={[s.small, { color: c.mute, marginTop: 6 }]}>
        Each index is shown through a popular fund that tracks it.{latest ? ` Updated ${new Date(latest).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}.` : ''}
      </Text>

      {m && m.news.length > 0 && (
        <>
          <Heading>What's happening</Heading>
          <View style={{ borderRadius: 12, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, paddingHorizontal: 16 }}>
            {m.news.map((n, i) => (
              <Pressable
                key={n.url}
                onPress={() => Linking.openURL(n.url)}
                accessibilityRole="link"
                style={({ pressed }) => ({ paddingVertical: 12, gap: 2, opacity: pressed ? 0.6 : 1, borderTopWidth: i ? 1 : 0, borderColor: c.line })}
              >
                <Text style={[s.label, { color: c.ink }]}>{n.headline}</Text>
                <Text style={[s.small, { color: c.mute }]}>{[n.source, n.time ? timeAgo(n.time) : ''].filter(Boolean).join(' · ')}</Text>
              </Pressable>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

function timeAgo(t: number) {
  const min = Math.round((Date.now() - t) / 60000);
  if (min < 60) return `${Math.max(1, min)} min ago`;
  const h = Math.round(min / 60);
  return h < 24 ? `${h} hr ago` : new Date(t).toLocaleDateString();
}
