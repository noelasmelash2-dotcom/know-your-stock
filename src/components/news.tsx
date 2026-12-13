import { Linking, Pressable, Text, View } from 'react-native';
import { s } from '@/components/ui';
import { useColors } from '@/lib/theme';
import type { NewsItem } from '@/lib/types';

export function timeAgo(t: number) {
  const min = Math.round((Date.now() - t) / 60000);
  if (min < 60) return `${Math.max(1, min)} min ago`;
  const h = Math.round(min / 60);
  return h < 24 ? `${h} hr ago` : new Date(t).toLocaleDateString();
}

/** Tappable news cards: headline, short summary, and a link out to the full story. */
export function NewsList({ items }: { items: NewsItem[] }) {
  const c = useColors();
  return (
    <View style={{ gap: 10 }}>
      {items.map((n) => (
        <Pressable
          key={n.url}
          onPress={() => Linking.openURL(n.url)}
          accessibilityRole="link"
          accessibilityHint={`Opens the full story${n.source ? ` on ${n.source}` : ''}`}
          style={({ pressed }) => ({
            borderRadius: 12, borderWidth: 1, borderColor: c.line, backgroundColor: c.card,
            padding: 14, gap: 6, opacity: pressed ? 0.7 : 1,
          })}
        >
          <Text style={[s.small, { color: c.mute }]}>{[n.source, n.time ? timeAgo(n.time) : ''].filter(Boolean).join(' · ')}</Text>
          <Text style={{ fontSize: 17, lineHeight: 23, fontWeight: '700', color: c.ink }}>{n.headline}</Text>
          {n.summary ? <Text style={[s.body, { color: c.mute }]} numberOfLines={3}>{n.summary}</Text> : null}
          <Text style={[s.label, { color: c.ink, marginTop: 2 }]}>{`Read the full story${n.source ? ` on ${n.source}` : ''} ↗`}</Text>
        </Pressable>
      ))}
    </View>
  );
}
