// Robinhood-style price chart: one clean line, green when up and red when
// down, range buttons underneath, and drag (or hover) to read any point.
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { s } from '@/components/ui';
import { chartPath, getChart, peek } from '@/lib/api';
import { useColors } from '@/lib/theme';
import type { Chart, ChartRange } from '@/lib/types';

const RANGES: { key: ChartRange; label: string }[] = [
  { key: '1d', label: '1D' }, { key: '5d', label: '1W' }, { key: '1mo', label: '1M' },
  { key: '3mo', label: '3M' }, { key: '1y', label: '1Y' }, { key: '5y', label: '5Y' },
];
const H = 200;

export type Scrub = { price: number; time: number; change: number; changePct: number } | null;

export function PriceChart({ symbol, onScrub, onRangeMove }: {
  symbol: string;
  /** Point under the finger or mouse, or null when let go. */
  onScrub: (s: Scrub) => void;
  /** Change over the chosen range, so the header can show it. */
  onRangeMove: (m: { change: number; changePct: number; label: string } | null) => void;
}) {
  const c = useColors();
  const [range, setRange] = useState<ChartRange>('1d');
  const [data, setData] = useState<Chart | null | undefined>(undefined);
  const [w, setW] = useState(0);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    let live = true;
    setData(peek<Chart>(chartPath(symbol, range)));
    getChart(symbol, range).then((d) => live && setData(d)).catch(() => live && setData(null));
    // Keep the day chart live while the page is open.
    const t = range === '1d' ? setInterval(() => getChart(symbol, '1d').then((d) => live && setData(d)).catch(() => {}), 60_000) : undefined;
    return () => { live = false; if (t) clearInterval(t); };
  }, [symbol, range]);

  const base = data ? (range === '1d' && data.prevClose ? data.prevClose : data.p[0]) : 0;
  const last = data ? data.p[data.p.length - 1] : 0;
  const up = last >= base;
  const tone = up ? c.up : c.down;
  const label = RANGES.find((r) => r.key === range)!.label;

  useEffect(() => {
    if (!data || !base) { onRangeMove(null); return; }
    onRangeMove({ change: last - base, changePct: ((last - base) / base) * 100, label });
  }, [data, base, last, label]); // eslint-disable-line react-hooks/exhaustive-deps

  if (data === null) return null; // no history available: hide the chart quietly
  const pad = 8;
  let path = '', area = '', x = (_i: number) => 0, y = (_v: number) => 0;
  if (data && w > 0) {
    const lo = Math.min(...data.p, range === '1d' && data.prevClose ? data.prevClose : Infinity);
    const hi = Math.max(...data.p, range === '1d' && data.prevClose ? data.prevClose : -Infinity);
    const span = hi - lo || 1;
    x = (i: number) => (i / (data.p.length - 1)) * w;
    y = (v: number) => pad + (1 - (v - lo) / span) * (H - pad * 2);
    path = data.p.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
    area = `${path} L${w},${H} L0,${H} Z`;
  }

  const pick = (px: number) => {
    if (!data || w <= 0) return;
    const i = Math.max(0, Math.min(data.p.length - 1, Math.round((px / w) * (data.p.length - 1))));
    setHover(i);
    const price = data.p[i];
    onScrub({ price, time: data.t[i], change: price - base, changePct: ((price - base) / base) * 100 });
  };
  const leave = () => { setHover(null); onScrub(null); };
  const fromEvent = (e: GestureResponderEvent) => pick(e.nativeEvent.locationX);

  return (
    <View style={{ marginTop: 12 }}>
      <View
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
        style={{ height: H, justifyContent: 'center' }}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={fromEvent}
        onResponderMove={fromEvent}
        onResponderRelease={leave}
        onResponderTerminate={leave}
        // Hover to read prices with a mouse (website).
        {...({ onPointerMove: (e: { nativeEvent: { offsetX?: number; locationX?: number } }) => pick(e.nativeEvent.offsetX ?? e.nativeEvent.locationX ?? 0), onPointerLeave: leave } as object)}
        accessible
        accessibilityLabel={data ? `Price chart, ${label}: ${up ? 'up' : 'down'} ${Math.abs(((last - base) / base) * 100).toFixed(2)}%` : 'Loading price chart'}
      >
        {!data ? (
          <ActivityIndicator color={c.mute} />
        ) : w > 0 ? (
          <Svg width={w} height={H} pointerEvents="none">
            <Defs>
              <LinearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={tone} stopOpacity={0.18} />
                <Stop offset="1" stopColor={tone} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            {range === '1d' && data.prevClose ? (
              <Line x1={0} x2={w} y1={y(data.prevClose)} y2={y(data.prevClose)} stroke={c.mute} strokeWidth={1} strokeDasharray="2,4" />
            ) : null}
            <Path d={area} fill="url(#fill)" />
            <Path d={path} fill="none" stroke={tone} strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round" />
            {hover != null && (
              <>
                <Line x1={x(hover)} x2={x(hover)} y1={0} y2={H} stroke={c.mute} strokeWidth={1} />
                <Circle cx={x(hover)} cy={y(data.p[hover])} r={5} fill={tone} stroke={c.bg} strokeWidth={2} />
              </>
            )}
          </Svg>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, borderBottomWidth: 1, borderColor: c.line, paddingBottom: 8 }} accessibilityRole="tablist">
        {RANGES.map((r) => {
          const on = r.key === range;
          return (
            <Pressable
              key={r.key}
              onPress={() => setRange(r.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={{ minWidth: 44, minHeight: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? tone : 'transparent' }}
            >
              <Text style={[s.small, { fontWeight: '800', color: on ? c.bg : tone }]}>{r.label}</Text>
            </Pressable>
          );
        })}
      </View>
      {data ? <Text style={[s.small, { color: c.mute, fontSize: 12, marginTop: 4 }]}>{`Chart: ${data.source}. Drag across it to see past prices.`}</Text> : null}
    </View>
  );
}
