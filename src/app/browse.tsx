import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { BackBar } from '@/components/BackBar';
import { Body, Heading, s } from '@/components/ui';
import { prefetchStock } from '@/lib/api';
import { ETF_GROUPS, STOCK_GROUPS } from '@/lib/catalog';
import { useColors } from '@/lib/theme';

type Kind = 'stocks' | 'etfs';

const INTRO: Record<Kind, { title: string; text: string }> = {
  stocks: { title: 'Stocks', text: 'A stock is a piece of one company. If that company does well, your piece can grow. If it struggles, it can shrink, so single stocks swing more than funds.' },
  etfs: { title: 'ETFs', text: 'An ETF (exchange-traded fund) is a basket of many stocks or bonds that you buy in one go, like buying a whole fruit basket instead of one apple. Spreading out like this usually means a smoother ride.' },
};

export default function Browse() {
  const c = useColors();
  const params = useLocalSearchParams<{ type?: string }>();
  const kind: Kind = params.type === 'etfs' ? 'etfs' : 'stocks';
  const groups = kind === 'etfs' ? ETF_GROUPS : STOCK_GROUPS;

  return (
    <View style={{ flex: 1 }}>
      <BackBar title="Browse" />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48, maxWidth: 760, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', gap: 4, padding: 4, borderRadius: 12, borderWidth: 1, borderColor: c.line, backgroundColor: c.card }} accessibilityRole="tablist">
          {(['stocks', 'etfs'] as Kind[]).map((k) => {
            const on = k === kind;
            return (
              <Pressable
                key={k}
                onPress={() => router.setParams({ type: k })}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                style={{ flex: 1, minHeight: 44, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.accent : 'transparent' }}
              >
                <Text style={[s.label, { color: on ? c.onAccent : c.mute }]}>{INTRO[k].title}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={{ fontSize: 32, lineHeight: 36, fontWeight: '800', color: c.ink, letterSpacing: -0.5, marginTop: 20 }}>{INTRO[kind].title}</Text>
        <Body muted>{INTRO[kind].text}</Body>

        {groups.map((g) => (
          <View key={g.title}>
            <Heading>{g.title}</Heading>
            <Text style={[s.small, { color: c.mute, marginTop: -4, marginBottom: 10 }]}>{g.about}</Text>
            <View style={{ borderRadius: 12, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, paddingHorizontal: 14 }}>
              {g.items.map((it, i) => (
                <Pressable
                  key={it.symbol}
                  onHoverIn={() => prefetchStock(it.symbol)} onPressIn={() => prefetchStock(it.symbol)} onPress={() => router.push({ pathname: '/stock/[symbol]', params: { symbol: it.symbol } })}
                  accessibilityRole="button"
                  style={({ pressed }) => ({ minHeight: 56, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: i ? 1 : 0, borderColor: c.line, opacity: pressed ? 0.6 : 1 })}
                >
                  <Text style={{ fontSize: 15, fontWeight: '800', color: c.ink, width: 56 }}>{it.symbol}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[s.label, { color: c.ink }]} numberOfLines={1}>{it.name}</Text>
                    <Text style={[s.small, { color: c.mute }]} numberOfLines={1}>{it.blurb}</Text>
                  </View>
                  <Text style={{ fontSize: 20, color: c.mute }}>›</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ))}
        <Text style={[s.small, { color: c.mute, marginTop: 20 }]}>
          These are well-known examples to start exploring, not recommendations. Use search to find any other listed stock or fund.
        </Text>
      </ScrollView>
    </View>
  );
}
