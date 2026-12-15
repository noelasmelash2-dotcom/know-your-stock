// Research widgets inspired by the most popular stock sites and apps.
// Each one says where the idea came from in a comment.
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import Svg, { Circle, Line, Polygon, Text as SvgText } from 'react-native-svg';
import { Body, Card, Heading, s } from '@/components/ui';
import { getPeers, prefetchStock } from '@/lib/api';
import { money, pct } from '@/lib/explain';
import { fairValue, overall, performance, scorecard, type Factor } from '@/lib/scores';
import { useColors } from '@/lib/theme';
import type { Level, Peer, SectorTile, StockData } from '@/lib/types';

const FONT = Platform.OS === 'web' ? 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif' : undefined;
const open = (symbol: string) => router.push({ pathname: '/stock/[symbol]', params: { symbol } });

// ---------- Scorecard: Simply Wall St "Snowflake" shape + Seeking Alpha letter grades ----------
function Snowflake({ factors, color }: { factors: Factor[]; color: string }) {
  const c = useColors();
  const size = 300, mid = size / 2, r = 92;
  const n = factors.length;
  const at = (i: number, k: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    return [mid + Math.cos(a) * r * k, mid + Math.sin(a) * r * k];
  };
  const ring = (k: number) => factors.map((_, i) => at(i, k).join(',')).join(' ');
  const shape = factors.map((f, i) => at(i, Math.max(0.06, (f.score ?? 0) / 6)).join(',')).join(' ');
  return (
    <View style={{ width: '100%', maxWidth: size, aspectRatio: 1 }}>
    <Svg width="100%" height="100%" viewBox={`0 0 ${size} ${size}`}>
      {[1 / 3, 2 / 3, 1].map((k) => <Polygon key={k} points={ring(k)} fill="none" stroke={c.line} strokeWidth={1} />)}
      {factors.map((_, i) => {
        const [x, y] = at(i, 1);
        return <Line key={i} x1={mid} y1={mid} x2={x} y2={y} stroke={c.line} strokeWidth={1} />;
      })}
      <Polygon points={shape} fill={color} fillOpacity={0.35} stroke={color} strokeWidth={2} />
      {factors.map((f, i) => {
        const [x, y] = at(i, 1.3);
        return (
          <SvgText key={f.key} x={x} y={y + 4} fontSize={13} fontWeight="700" fontFamily={FONT} fill={c.ink} textAnchor="middle">
            {f.label}
          </SvgText>
        );
      })}
      <Circle cx={mid} cy={mid} r={2} fill={c.mute} />
    </Svg>
    </View>
  );
}

export function Scorecard({ data }: { data: StockData }) {
  const c = useColors();
  const factors = scorecard(data);
  const o = overall(factors);
  if (!o) return null;
  const color = o.score >= 4 ? c.up : o.score >= 2.5 ? c.risk : c.down;
  return (
    <>
      <Heading>Scorecard at a glance</Heading>
      <Card>
        <Body muted>
          A bigger, fuller shape means stronger numbers. Each side is scored from F to A+ using simple rules on the latest figures.
        </Body>
        <View style={{ alignItems: 'center' }} accessible accessibilityLabel={factors.map((f) => `${f.label} ${f.grade}`).join(', ')}>
          <Snowflake factors={factors} color={color} />
        </View>
        <Body>{`Strongest: ${o.best.label.toLowerCase()} (${o.best.grade}). Weakest: ${o.worst.label.toLowerCase()} (${o.worst.grade}).`}</Body>
        {factors.map((f, i) => (
          <View key={f.key} style={{ flexDirection: 'row', gap: 12, paddingVertical: 10, borderTopWidth: i === 0 ? 1 : 0, borderBottomWidth: 1, borderColor: c.line, alignItems: 'center' }}>
            <View style={{ width: 44, height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: gradeColor(f.score, c) }}>
              <Text style={{ fontSize: 16, fontWeight: '800', color: '#ffffff' }}>{f.grade}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.label, { color: c.ink }]}>{f.label}</Text>
              <Text style={[s.small, { color: c.mute }]}>{f.why}</Text>
            </View>
          </View>
        ))}
        <Text style={[s.small, { color: c.mute }]}>
          Grades are absolute, not ranked against the company's industry, so a bank and a software company are judged by the same rules.
        </Text>
      </Card>
    </>
  );
}

function gradeColor(score: number | null, c: ReturnType<typeof useColors>) {
  if (score == null) return c.mute;
  if (score >= 4.5) return '#0a8f4e';
  if (score >= 3) return '#5b8c2a';
  if (score >= 2) return '#c27c0e';
  return '#d92d20';
}

// ---------- Fair value: Morningstar "price vs fair value" + star rating ----------
export function FairValue({ data, level }: { data: StockData; level: Level }) {
  const c = useColors();
  const fv = fairValue(data);
  if (!fv || data.price == null) return null;
  const fmt = (n: number) => money(n, data.currency);
  // Scale from 40% below fair value to 60% above it.
  const lo = fv.fair * 0.6, hi = fv.fair * 1.6;
  const pos = (v: number) => `${Math.min(100, Math.max(0, ((v - lo) / (hi - lo)) * 100))}%` as const;
  const tone = fv.stars >= 4 ? c.up : fv.stars <= 2 ? c.down : c.ink;
  return (
    <>
      <Heading>Is the price fair?</Heading>
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 }}>
          <Text style={{ fontSize: 22, fontWeight: '800', color: tone }}>{fv.verdict}</Text>
          <Text style={{ fontSize: 20, color: c.risk, letterSpacing: 2 }} accessibilityLabel={`${fv.stars} of 5 stars`}>
            {'★'.repeat(fv.stars)}<Text style={{ color: c.line }}>{'★'.repeat(5 - fv.stars)}</Text>
          </Text>
        </View>
        <Body>
          {level === 'beginner'
            ? `If people paid what they usually pay for ${data.name}'s profits, one share would cost about ${fmt(fv.fair)}. Today it costs ${fmt(data.price)}.`
            : `At its usual P/E of ${fv.usualPe.toFixed(1)} (median of the last ${fv.years} years), the shares would be worth about ${fmt(fv.fair)}, against ${fmt(data.price)} now: ${fv.ratio >= 1 ? `${pct((fv.ratio - 1) * 100, 0)} above` : `${pct((1 - fv.ratio) * 100, 0)} below`} that estimate.`}
        </Body>
        <View style={{ marginTop: 14, marginBottom: 4 }}>
          <View style={{ flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden' }}>
            <View style={{ width: pos(fv.low), backgroundColor: c.up, opacity: 0.55 }} />
            <View style={{ width: `${parseFloat(pos(fv.high)) - parseFloat(pos(fv.low))}%`, backgroundColor: c.line }} />
            <View style={{ flex: 1, backgroundColor: c.down, opacity: 0.55 }} />
          </View>
          <View style={{ position: 'absolute', left: pos(data.price), top: -6, width: 4, height: 24, marginLeft: -2, borderRadius: 2, backgroundColor: c.ink }} />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={[s.small, { color: c.up }]}>Cheap</Text>
          <Text style={[s.small, { color: c.mute }]}>{`Fair ${fmt(fv.low)} to ${fmt(fv.high)}`}</Text>
          <Text style={[s.small, { color: c.down }]}>Pricey</Text>
        </View>
        <Text style={[s.small, { color: c.mute }]}>
          A rough estimate from the company's own past P/E, not a prediction. It ignores changes in growth, interest rates and the business itself. A cheap-looking price can stay cheap for good reasons.
        </Text>
      </Card>
    </>
  );
}

// ---------- Performance: Yahoo Finance / TradingView performance strip vs the S&P 500 ----------
export function Performance({ data, level }: { data: StockData; level: Level }) {
  const c = useColors();
  const rows = performance(data).filter((p) => p.ret != null);
  if (!rows.length) return null;
  const year = rows.find((r) => r.label === '1 year');
  return (
    <>
      <Heading>How the price has moved</Heading>
      <Card>
        {year && year.vsSp != null && (
          <Body>{`Over the past year it is ${year.ret! >= 0 ? 'up' : 'down'} ${pct(Math.abs(year.ret!))}, ${year.vsSp >= 0 ? 'beating' : 'trailing'} the S&P 500 by about ${pct(Math.abs(year.vsSp))}.`}</Body>
        )}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 }}>
          {rows.map((p) => {
            const up = p.ret! >= 0;
            return (
              <View key={p.label} style={{ width: '33.33%', padding: 4 }}>
                <View style={{ borderRadius: 10, borderWidth: 1, borderColor: c.line, backgroundColor: c.bg, padding: 10, gap: 2 }}>
                  <Text style={[s.small, { color: c.mute }]}>{p.label}</Text>
                  <Text style={{ fontSize: 17, fontWeight: '800', color: up ? c.up : c.down }}>{`${up ? '+' : '−'}${pct(Math.abs(p.ret!))}`}</Text>
                  {level !== 'beginner' && p.vsSp != null ? (
                    <Text style={[s.small, { color: c.mute }]}>{`${p.vsSp >= 0 ? '+' : '−'}${pct(Math.abs(p.vsSp))} vs S&P`}</Text>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
        <Text style={[s.small, { color: c.mute }]}>Past moves don't predict future ones.</Text>
      </Card>
    </>
  );
}

// ---------- Earnings history: Stock Analysis / Yahoo Finance "Financials" yearly bars ----------
export function ProfitHistory({ data }: { data: StockData }) {
  const c = useColors();
  const eps = [...(data.history?.eps ?? [])].reverse(); // oldest first
  if (eps.length < 3) return null;
  const maxAbs = Math.max(...eps.map((e) => Math.abs(e.v)), 0.01);
  const first = eps[0], last = eps[eps.length - 1];
  const rising = last.v > first.v;
  return (
    <>
      <Heading>Profit per share over the years</Heading>
      <Card>
        <Body>{`From ${first.year} to ${last.year}, profit per share went from $${first.v.toFixed(2)} to $${last.v.toFixed(2)}${rising ? ', a rising trend.' : '. It has not grown.'}`}</Body>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 140, marginTop: 8 }}>
          {eps.map((e) => (
            <View key={e.year} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
              <Text style={[s.small, { color: c.ink, fontSize: 12 }]}>{`$${e.v.toFixed(2)}`}</Text>
              <View style={{ width: '70%', height: `${Math.max(3, (Math.abs(e.v) / maxAbs) * 80)}%`, borderRadius: 4, backgroundColor: e.v >= 0 ? c.up : c.down }} />
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {eps.map((e) => <Text key={e.year} style={[s.small, { flex: 1, textAlign: 'center', color: c.mute }]}>{e.year}</Text>)}
        </View>
        <Text style={[s.small, { color: c.mute }]}>Red bars are years with a loss. From yearly company filings.</Text>
      </Card>
    </>
  );
}

// ---------- Similar companies: Yahoo Finance "People also watch" / Morningstar competitors ----------
export function Peers({ symbol }: { symbol: string }) {
  const c = useColors();
  const [peers, setPeers] = useState<Peer[] | null>(null);
  useEffect(() => {
    let live = true;
    setPeers(null);
    getPeers(symbol).then((p) => live && setPeers(p)).catch(() => live && setPeers([]));
    return () => { live = false; };
  }, [symbol]);
  if (!peers || peers.length === 0) return null;
  return (
    <>
      <Heading>Similar companies</Heading>
      <Card>
        <Body muted>Companies in the same industry. Comparing with them shows whether a number is normal for this kind of business.</Body>
        {peers.map((p, i) => {
          const up = (p.changePct ?? 0) >= 0;
          return (
            <View key={p.symbol} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 52, borderTopWidth: i === 0 ? 0 : 1, borderColor: c.line }}>
              <Pressable onHoverIn={() => prefetchStock(p.symbol)} onPressIn={() => prefetchStock(p.symbol)} onPress={() => open(p.symbol)} accessibilityRole="link" style={{ flex: 1, minHeight: 48, justifyContent: 'center' }}>
                <Text style={[s.label, { color: c.ink }]} numberOfLines={1}>{p.name}</Text>
                <Text style={[s.small, { color: c.mute }]}>
                  {p.symbol}
                  {p.price != null ? `  ·  ${money(p.price)}` : ''}
                  {p.changePct != null ? <Text style={{ color: up ? c.up : c.down }}>{`  ${up ? '▲' : '▼'} ${pct(Math.abs(p.changePct), 2)}`}</Text> : null}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => router.push({ pathname: '/compare', params: { a: symbol, b: p.symbol } })}
                accessibilityRole="button"
                accessibilityLabel={`Compare ${symbol} with ${p.symbol}`}
                style={{ minHeight: 36, paddingHorizontal: 12, borderRadius: 18, borderWidth: 1, borderColor: c.line, justifyContent: 'center' }}
              >
                <Text style={[s.small, { color: c.ink, fontWeight: '700' }]}>Compare</Text>
              </Pressable>
            </View>
          );
        })}
      </Card>
    </>
  );
}

// ---------- Sector heat map: TradingView / Finviz market heat maps ----------
export function SectorHeatMap({ sectors }: { sectors: SectorTile[] }) {
  const c = useColors();
  const known = sectors.filter((x) => x.changePct != null);
  if (!known.length) return null;
  const sorted = [...known].sort((a, b) => b.changePct! - a.changePct!);
  const best = sorted[0], worst = sorted[sorted.length - 1];
  const shade = (p: number | null) => {
    if (p == null) return c.line;
    const k = Math.min(1, Math.abs(p) / 2); // full color at ±2%
    const [r, g, b] = p >= 0 ? [10, 143, 78] : [217, 45, 32];
    return `rgba(${r},${g},${b},${0.25 + k * 0.75})`;
  };
  return (
    <View>
      <Heading>Which parts of the market are moving</Heading>
      <Text style={[s.body, { color: c.ink, marginBottom: 10 }]}>
        {`Best today: ${best.name.toLowerCase()} (${best.changePct! >= 0 ? '+' : '−'}${pct(Math.abs(best.changePct!), 2)}). Weakest: ${worst.name.toLowerCase()} (${worst.changePct! >= 0 ? '+' : '−'}${pct(Math.abs(worst.changePct!), 2)}).`}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {sectors.map((x) => (
          <Pressable
            key={x.symbol}
            onHoverIn={() => prefetchStock(x.symbol)} onPressIn={() => prefetchStock(x.symbol)} onPress={() => open(x.symbol)}
            accessibilityRole="button"
            accessibilityLabel={`${x.name}, ${x.changePct == null ? 'no data' : `${x.changePct >= 0 ? 'up' : 'down'} ${pct(Math.abs(x.changePct), 2)}`}`}
            style={({ pressed }) => ({ flexGrow: 1, flexBasis: '30%', minHeight: 64, borderRadius: 10, padding: 10, justifyContent: 'center', backgroundColor: shade(x.changePct), opacity: pressed ? 0.7 : 1 })}
          >
            <Text style={{ fontSize: 13, fontWeight: '700', color: '#ffffff' }} numberOfLines={2}>{x.name}</Text>
            <Text style={{ fontSize: 16, fontWeight: '800', color: '#ffffff' }}>
              {x.changePct == null ? '—' : `${x.changePct >= 0 ? '+' : '−'}${pct(Math.abs(x.changePct), 2)}`}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={[s.small, { color: c.mute, marginTop: 6 }]}>Each tile is a fund holding that sector's biggest US companies. Greener is up more, redder is down more. Tap one to learn about it.</Text>
    </View>
  );
}
