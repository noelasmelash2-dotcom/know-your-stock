import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Body, Chip, s } from '@/components/ui';
import { errorText, searchStocks } from '@/lib/api';
import { useColors } from '@/lib/theme';
import { clearRecent, getRecent, type Recent } from '@/lib/storage';
import type { SearchHit } from '@/lib/types';

const POPULAR: Recent[] = [
  { symbol: 'AAPL', name: 'Apple' },
  { symbol: 'NVDA', name: 'Nvidia' },
  { symbol: 'MSFT', name: 'Microsoft' },
  { symbol: 'AMZN', name: 'Amazon' },
  { symbol: 'TSLA', name: 'Tesla' },
  { symbol: 'KO', name: 'Coca-Cola' },
  { symbol: 'COST', name: 'Costco' },
  { symbol: 'DIS', name: 'Disney' },
];

export default function Search() {
  const c = useColors();
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [recent, setRecent] = useState<Recent[]>([]);
  useFocusEffect(useCallback(() => { setRecent(getRecent()); }, []));

  // Debounced search as the person types.
  useEffect(() => {
    const term = q.trim();
    if (!term) { setHits([]); setError(''); return; }
    let live = true;
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const r = await searchStocks(term);
        if (live) { setHits(r); setError(r.length ? '' : 'No listed stocks match that search.'); }
      } catch (e) {
        if (live) setError(errorText(e));
      } finally {
        if (live) setLoading(false);
      }
    }, 350);
    return () => { live = false; clearTimeout(t); };
  }, [q]);

  const open = (symbol: string) => router.push({ pathname: '/stock/[symbol]', params: { symbol } });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <FlatList
        data={hits}
        keyExtractor={(h) => h.symbol}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, maxWidth: 760, width: '100%', alignSelf: 'center' }}
        ListHeaderComponent={
          <View style={{ gap: 12, marginBottom: 12 }}>
            <Text style={{ fontSize: 36, lineHeight: 40, fontWeight: '800', letterSpacing: -0.5, color: c.ink, marginTop: 12 }}>
              Know what you're buying
            </Text>
            <Body muted>Search any listed company by name or ticker, then pick your level.</Body>
            <TextInput
              value={q}
              onChangeText={setQ}
              placeholder="Try Apple, TSLA, Coca-Cola…"
              placeholderTextColor={c.mute}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              onSubmitEditing={() => hits[0] && open(hits[0].symbol)}
              accessibilityLabel="Company name or ticker"
              style={{ fontSize: 17, minHeight: 50, borderWidth: 1, borderColor: c.line, borderRadius: 12, paddingHorizontal: 14, color: c.ink, backgroundColor: c.card }}
            />
            {!q && recent.length > 0 && (
              <View style={{ gap: 8 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={[s.label, { color: c.mute }]}>Recently viewed</Text>
                  <Pressable onPress={() => { clearRecent(); setRecent([]); }} accessibilityRole="button" hitSlop={12}>
                    <Text style={[s.small, { color: c.mute, textDecorationLine: 'underline' }]}>Clear</Text>
                  </Pressable>
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {recent.map((p) => <Chip key={p.symbol} label={`${p.symbol} · ${p.name}`} onPress={() => open(p.symbol)} />)}
                </View>
              </View>
            )}
            {!q && (
              <View style={{ gap: 8 }}>
                <Text style={[s.label, { color: c.mute }]}>Popular to look up</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {POPULAR.map((p) => <Chip key={p.symbol} label={`${p.symbol} · ${p.name}`} onPress={() => open(p.symbol)} />)}
                </View>
              </View>
            )}
            {!q && (
              <Pressable onPress={() => router.push('/compare')} accessibilityRole="link" style={{ minHeight: 44, justifyContent: 'center' }}>
                <Text style={[s.label, { color: c.ink, textDecorationLine: 'underline' }]}>Compare two stocks side by side</Text>
              </Pressable>
            )}
            {loading && <ActivityIndicator color={c.accent} />}
            {error ? <Body muted>{error}</Body> : null}
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => open(item.symbol)}
            accessibilityRole="button"
            style={({ pressed }) => ({ paddingVertical: 14, borderBottomWidth: 1, borderColor: c.line, opacity: pressed ? 0.6 : 1, flexDirection: 'row', gap: 12, alignItems: 'center' })}
          >
            <Text style={{ fontSize: 17, fontWeight: '800', color: c.ink, minWidth: 72 }}>{item.symbol}</Text>
            <Text style={[s.body, { color: c.ink, flex: 1 }]} numberOfLines={1}>{item.name}</Text>
          </Pressable>
        )}
        ListFooterComponent={
          <Pressable onPress={() => router.push('/about')} accessibilityRole="link" style={{ marginTop: 24, minHeight: 44, justifyContent: 'center' }}>
            <Text style={[s.small, { color: c.mute }]}>
              For education only, not financial advice. <Text style={{ textDecorationLine: 'underline' }}>About this site and its data</Text>
            </Text>
          </Pressable>
        }
      />
    </SafeAreaView>
  );
}
