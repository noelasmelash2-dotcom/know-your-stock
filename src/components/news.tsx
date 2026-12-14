import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { s } from '@/components/ui';
import { useColors } from '@/lib/theme';
import type { NewsItem } from '@/lib/types';

export function timeAgo(t: number) {
  const min = Math.round((Date.now() - t) / 60000);
  if (min < 60) return `${Math.max(1, min)} min ago`;
  const h = Math.round(min / 60);
  return h < 24 ? `${h} hr ago` : new Date(t).toLocaleDateString();
}

/** Tappable news cards. Each opens the story page inside the site. */
export function NewsList({ items, symbol }: { items: NewsItem[]; symbol?: string }) {
  const c = useColors();
  return (
    <View style={{ gap: 10 }}>
      {items.map((n) => (
        <Pressable
          key={n.id}
          onPress={() => router.push({ pathname: '/news/[id]', params: symbol ? { id: n.id, symbol } : { id: n.id } })}
          accessibilityRole="link"
          style={({ pressed }) => ({
            borderRadius: 12, borderWidth: 1, borderColor: c.line, backgroundColor: c.card,
            padding: 14, gap: 6, opacity: pressed ? 0.7 : 1,
          })}
        >
          <Text style={[s.small, { color: c.mute }]}>{[n.source, n.time ? timeAgo(n.time) : ''].filter(Boolean).join(' · ')}</Text>
          <Text style={{ fontSize: 17, lineHeight: 23, fontWeight: '700', color: c.ink }}>{n.headline}</Text>
          {n.summary ? <Text style={[s.body, { color: c.mute }]} numberOfLines={3}>{n.summary}</Text> : null}
          <Text style={[s.label, { color: c.ink, marginTop: 2 }]}>Read more ›</Text>
        </Pressable>
      ))}
    </View>
  );
}
