import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import type { Read, Row } from '@/lib/explain';
import { TERMS, type Term } from '@/lib/terms';
import { useLevel } from '@/lib/level';
import { useColors } from '@/lib/theme';
import type { Level } from '@/lib/types';

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  const c = useColors();
  return (
    <View style={[s.card, { backgroundColor: c.card, borderColor: c.line }]}>
      {title ? <Text style={[s.h3, { color: c.ink }]}>{title}</Text> : null}
      {children}
    </View>
  );
}

export function Heading({ children }: { children: ReactNode }) {
  const c = useColors();
  return <Text style={[s.h2, { color: c.ink }]} accessibilityRole="header">{children}</Text>;
}

export function Body({ children, muted }: { children: ReactNode; muted?: boolean }) {
  const c = useColors();
  return <Text style={[s.body, { color: muted ? c.mute : c.ink }]}>{children}</Text>;
}

export function Bullets({ items, color }: { items: string[]; color?: string }) {
  const c = useColors();
  return (
    <View style={{ gap: 6 }}>
      {items.map((t) => (
        <View key={t} style={{ flexDirection: 'row', gap: 8 }}>
          <Text style={[s.body, { color: color ?? c.mute }]}>•</Text>
          <Text style={[s.body, { color: c.ink, flex: 1 }]}>{t}</Text>
        </View>
      ))}
    </View>
  );
}

const READ_LABEL: Record<Read, string> = { good: 'Strong', neutral: 'Okay', watch: 'Watch' };

export function MetricRow({ row, last }: { row: Row; last?: boolean }) {
  const c = useColors();
  const [open, setOpen] = useState(false);
  const term = TERMS[row.label];
  const tagColor = row.read === 'good' ? c.up : row.read === 'watch' ? c.down : c.mute;
  return (
    <View style={[s.metric, !last && { borderBottomWidth: 1, borderColor: c.line }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 }}>
          <TermLabel label={row.label} open={open} onToggle={term ? () => setOpen((o) => !o) : undefined} style={[s.label, { color: c.ink }]} />
          {row.read ? (
            <Text style={[s.tag, { color: tagColor, borderColor: tagColor }]}>{READ_LABEL[row.read]}</Text>
          ) : null}
        </View>
        <Text style={[s.value, { color: c.ink }]}>{row.value}</Text>
      </View>
      <Text style={[s.small, { color: c.mute }]}>{row.meaning}</Text>
      {open && term ? <TermBox term={term} /> : null}
    </View>
  );
}

/** A label with a dotted underline that opens its plain-English meaning. */
export function TermLabel({ label, open, onToggle, style }: { label: string; open: boolean; onToggle?: () => void; style: StyleProp<TextStyle> }) {
  const c = useColors();
  if (!onToggle) return <Text style={style}>{label}</Text>;
  return (
    <Pressable onPress={onToggle} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityHint="Shows what this means" hitSlop={6}>
      <Text style={[style, { textDecorationLine: 'underline', textDecorationStyle: 'dotted', textDecorationColor: c.mute }]}>
        {label}<Text style={{ color: c.mute, fontSize: 12 }}>{open ? '  ✕' : '  ⓘ'}</Text>
      </Text>
    </Pressable>
  );
}

export function TermBox({ term }: { term: Term }) {
  const c = useColors();
  return (
    <View style={{ marginTop: 6, padding: 12, borderRadius: 10, backgroundColor: c.bg, borderWidth: 1, borderColor: c.line, gap: 4 }}>
      <Text style={[s.small, { color: c.ink }]}>{term.meaning}</Text>
      <Text style={[s.small, { color: c.mute }]}>{`What's good or bad: ${term.read}`}</Text>
    </View>
  );
}

export function RiskMeter({ step, label }: { step: number; label: string }) {
  const c = useColors();
  return (
    <View accessible accessibilityLabel={`Risk level: ${label}`}>
      <View style={{ flexDirection: 'row', gap: 4, marginVertical: 8 }}>
        {[1, 2, 3].map((n) => (
          <View key={n} style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: n <= step ? c.risk : c.line }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={[s.small, { color: c.mute }]}>Steadier</Text>
        <Text style={[s.label, { color: c.ink }]}>{label}</Text>
        <Text style={[s.small, { color: c.mute }]}>Bumpier</Text>
      </View>
    </View>
  );
}

export function RangeBar({ low, high, now, fmt }: { low: number; high: number; now: number; fmt: (n: number) => string }) {
  const c = useColors();
  const p = high > low ? Math.min(1, Math.max(0, (now - low) / (high - low))) : 0.5;
  return (
    <View accessible accessibilityLabel={`52-week range ${fmt(low)} to ${fmt(high)}, now ${fmt(now)}`}>
      <View style={{ height: 10, borderRadius: 5, backgroundColor: c.line, marginTop: 12 }}>
        <View style={{ position: 'absolute', left: `${p * 100}%`, top: -5, width: 4, height: 20, marginLeft: -2, borderRadius: 2, backgroundColor: c.accent }} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
        <Text style={[s.small, { color: c.mute }]}>Low {fmt(low)}</Text>
        <Text style={[s.small, { color: c.mute }]}>High {fmt(high)}</Text>
      </View>
    </View>
  );
}

const LEVELS: { key: Level; label: string }[] = [
  { key: 'beginner', label: 'Beginner' },
  { key: 'intermediate', label: 'Intermediate' },
  { key: 'advanced', label: 'Advanced' },
];

export function LevelPicker() {
  const c = useColors();
  const { level, setLevel } = useLevel();
  return (
    <View style={{ flexDirection: 'row', gap: 4, padding: 4, borderRadius: 12, borderWidth: 1, borderColor: c.line, backgroundColor: c.card }} accessibilityRole="tablist">
      {LEVELS.map((l) => {
        const on = l.key === level;
        return (
          <Pressable
            key={l.key}
            onPress={() => setLevel(l.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={[s.levelBtn, { backgroundColor: on ? c.accent : 'transparent' }]}
          >
            <Text style={[s.label, { color: on ? c.onAccent : c.mute }]}>{l.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Chip({ label, onPress }: { label: string; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={[s.chip, { borderColor: c.line, backgroundColor: c.card }]}>
      <Text style={[s.body, { color: c.ink }]}>{label}</Text>
    </Pressable>
  );
}

export const s = StyleSheet.create({
  card: { borderRadius: 12, padding: 16, gap: 8, borderWidth: 1 },
  h2: { fontSize: 22, fontWeight: '800', marginTop: 24, marginBottom: 10 },
  h3: { fontSize: 16, fontWeight: '700' },
  body: { fontSize: 16, lineHeight: 24 },
  small: { fontSize: 14, lineHeight: 20 },
  label: { fontSize: 15, fontWeight: '700' },
  value: { fontSize: 20, fontWeight: '800' },
  tag: { fontSize: 12, fontWeight: '700', borderWidth: 1, borderRadius: 10, paddingHorizontal: 7, paddingVertical: 1, overflow: 'hidden' },
  metric: { paddingVertical: 12, gap: 2 },
  levelBtn: { flex: 1, minHeight: 40, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  chip: { minHeight: 44, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, justifyContent: 'center' },
});

export function Expandable({ title, children }: { title: string; children: ReactNode }) {
  const c = useColors();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ borderBottomWidth: 1, borderColor: c.line }}>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}
      >
        <Text style={[s.label, { color: c.ink, flex: 1 }]}>{title}</Text>
        <Text style={[s.label, { color: c.mute }]}>{open ? '−' : '+'}</Text>
      </Pressable>
      {open ? <View style={{ paddingBottom: 12 }}>{children}</View> : null}
    </View>
  );
}
