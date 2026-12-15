// Layout pieces for the stock page, modeled on the cleanest parts of the
// biggest stock apps: Yahoo Finance's key-statistics grid, Stock Analysis's
// jump-to tabs, Simply Wall St's rewards/risks summary, and skeleton loading.
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Pressable, ScrollView, Text, View } from 'react-native';
import { Card, Heading, s, TermBox, TermLabel } from '@/components/ui';
import { TERMS } from '@/lib/terms';
import { bigMoney, bullBear, figures, money, num, pct } from '@/lib/explain';
import { useColors } from '@/lib/theme';
import type { StockData } from '@/lib/types';

// ---------- Jump-to sections ----------
type Anchors = { set: (id: string, y: number) => void };
export const AnchorContext = createContext<Anchors>({ set: () => {} });

/** Invisible marker; must sit directly in the page's scroll content. */
export function Anchor({ id }: { id: string }) {
  const a = useContext(AnchorContext);
  return <View onLayout={(e) => a.set(id, e.nativeEvent.layout.y)} />;
}

export function JumpBar({ items, onJump }: { items: { id: string; label: string }[]; onJump: (id: string) => void }) {
  const c = useColors();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }} style={{ marginTop: 14 }}>
      {items.map((it) => (
        <Pressable
          key={it.id}
          onPress={() => onJump(it.id)}
          accessibilityRole="link"
          style={({ pressed }) => ({ minHeight: 36, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
        >
          <Text style={[s.small, { color: c.ink, fontWeight: '700' }]}>{it.label}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

// ---------- Key statistics (Yahoo Finance) ----------
export function KeyStats({ data, nextEarnings }: { data: StockData; nextEarnings?: string | null }) {
  const c = useColors();
  const f = figures(data);
  const [open, setOpen] = useState<string | null>(null);
  const m = (n: number | null) => money(n, data.currency);
  const cells: [string, string][] = [
    ['Previous close', m(data.prevClose)],
    ['Open', m(data.open)],
    ['Day range', data.dayLow != null && data.dayHigh != null ? `${m(data.dayLow)} – ${m(data.dayHigh)}` : '—'],
    ['52-week range', f.lo52 != null && f.hi52 != null ? `${m(f.lo52)} – ${m(f.hi52)}` : '—'],
    [data.kind === 'etf' ? 'Fund size' : 'Market cap', bigMoney(data.marketCapM, data.currency)],
    ['P/E ratio', f.pe != null && f.pe > 0 ? num(f.pe) : '—'],
    ['Dividend yield', f.divYield ? pct(f.divYield, 2) : 'None'],
    ['Beta', num(f.beta, 2)],
  ];
  if (nextEarnings) cells.push(['Next earnings', new Date(`${nextEarnings}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })]);
  const term = open ? TERMS[open] : undefined;
  return (
    <View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 }}>
        {cells.map(([k, v]) => (
          <View key={k} style={{ width: '50%', paddingVertical: 10, paddingRight: 12, borderBottomWidth: 1, borderColor: c.line }}>
            <TermLabel label={k} open={open === k} onToggle={TERMS[k] ? () => setOpen((o) => (o === k ? null : k)) : undefined} style={[s.small, { color: c.mute, fontSize: 13 }]} />
            <Text style={{ fontSize: 16, fontWeight: '700', color: c.ink }} numberOfLines={1}>{v}</Text>
          </View>
        ))}
      </View>
      {term ? <TermBox term={term} /> : <Text style={[s.small, { color: c.mute, fontSize: 12, marginTop: 6 }]}>Tap any underlined word to see what it means.</Text>}
    </View>
  );
}

// ---------- Rewards and risks (Simply Wall St) ----------
export function AtAGlance({ data }: { data: StockData }) {
  const c = useColors();
  const { bull, bear } = bullBear(data);
  if (!bull.length && !bear.length) return null;
  const row = (t: string, good: boolean) => (
    <View key={t} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
      <View style={{ width: 22, height: 22, borderRadius: 11, marginTop: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: good ? c.up : c.down }}>
        <Text style={{ color: c.bg, fontWeight: '800', fontSize: 13 }}>{good ? '✓' : '!'}</Text>
      </View>
      <Text style={[s.body, { color: c.ink, flex: 1 }]}>{t}</Text>
    </View>
  );
  return (
    <>
      <Heading>Rewards and risks</Heading>
      <Card>
        {bull.slice(0, 3).map((t) => row(t, true))}
        {bear.slice(0, 3).map((t) => row(t, false))}
        <Text style={[s.small, { color: c.mute }]}>Picked out from the latest numbers. Not a recommendation.</Text>
      </Card>
    </>
  );
}

// ---------- Skeleton while loading ----------
export function Skeleton() {
  const c = useColors();
  const o = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([
      Animated.timing(o, { toValue: 1, duration: 600, useNativeDriver: false }),
      Animated.timing(o, { toValue: 0.5, duration: 600, useNativeDriver: false }),
    ]));
    a.start();
    return () => a.stop();
  }, [o]);
  const box = (w: number | `${number}%`, h: number, mt = 10): ReactNode => <View style={{ width: w, height: h, borderRadius: 8, backgroundColor: c.line, marginTop: mt }} />;
  return (
    <Animated.View style={{ opacity: o, padding: 16, maxWidth: 760, width: '100%', alignSelf: 'center' }} accessibilityLabel="Loading">
      {box(90, 14, 0)}
      {box('60%', 28)}
      {box(170, 44, 16)}
      {box('45%', 18)}
      {box('100%', 200, 16)}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 8 }}>
        {[0, 1, 2, 3].map((i) => <View key={i} style={{ width: '46%', height: 40, borderRadius: 8, backgroundColor: c.line }} />)}
      </View>
    </Animated.View>
  );
}
