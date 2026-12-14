import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MarketToday } from '@/components/MarketToday';
import { useAuth } from '@/lib/auth';
import { Body, Chip, s } from '@/components/ui';
import { errorText, prefetchStock, searchStocks } from '@/lib/api';
import { useColors } from '@/lib/theme';
import { clearRecent, getRecent, type Recent } from '@/lib/storage';
import type { SearchHit } from '@/lib/types';

export default function Search() {
  const c = useColors();
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [recent, setRecent] = useState<Recent[]>([]);
  const auth = useAuth();
  const [filter, setFilter] = useState<'all' | 'stocks' | 'etfs'>('all');
  const isEtf = (h: SearchHit) => h.type === 'ETP';
  const shown = hits.filter((h) => filter === 'all' || (filter === 'etfs' ? isEtf(h) : !isEtf(h)));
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
        if (live) { setHits(r); setError(r.length ? '' : 'No listed stocks match that search.'); if (r[0]) prefetchStock(r[0].symbol); }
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
        data={shown}
        keyExtractor={(h) => h.symbol}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, maxWidth: 760, width: '100%', alignSelf: 'center' }}
        ListHeaderComponent={
          <View style={{ gap: 12, marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
              <Text style={[s.label, { color: c.mute }]}>Know Your Stock</Text>
              {auth.enabled && (
                <Pressable
                  onPress={() => router.push('/account')}
                  accessibilityRole="link"
                  style={({ pressed }) => ({ minHeight: 40, paddingHorizontal: 14, borderRadius: 20, justifyContent: 'center', backgroundColor: auth.email ? 'transparent' : c.accent, borderWidth: 1, borderColor: auth.email ? c.line : c.accent, opacity: pressed ? 0.7 : 1 })}
                >
                  <Text style={[s.label, { color: auth.email ? c.ink : c.onAccent }]}>{auth.email ? 'Account' : 'Log in / Sign up'}</Text>
                </Pressable>
              )}
            </View>
            {/* Slogan placeholder until the brand slogan is decided. */}
            <Text style={{ fontSize: 40, lineHeight: 44, fontWeight: '800', letterSpacing: -0.8, color: c.ink }}>
              Know what you're buying.
            </Text>
            <TextInput
              value={q}
              onChangeText={setQ}
              placeholder="Search any company or ticker"
              placeholderTextColor={c.mute}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              onSubmitEditing={() => hits[0] && open(hits[0].symbol)}
              accessibilityLabel="Company name or ticker"
              style={{ fontSize: 17, minHeight: 50, borderWidth: 1, borderColor: c.line, borderRadius: 12, paddingHorizontal: 14, color: c.ink, backgroundColor: c.card }}
            />
            {!!q && hits.length > 0 && (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {([['all', 'All'], ['stocks', 'Stocks'], ['etfs', 'ETFs']] as const).map(([k, label]) => {
                  const on = filter === k;
                  return (
                    <Pressable
                      key={k}
                      onPress={() => setFilter(k)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      style={{ minHeight: 40, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, justifyContent: 'center', borderColor: on ? c.accent : c.line, backgroundColor: on ? c.accent : c.card }}
                    >
                      <Text style={[s.label, { color: on ? c.onAccent : c.ink }]}>{label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
            {!!q && hits.length > 0 && shown.length === 0 && <Body muted>No matches of that type. Try All.</Body>}
            {!q && (
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {([
                  ['stocks', 'Stocks', 'Single companies, by industry'],
                  ['etfs', 'ETFs', 'Funds that hold many stocks'],
                ] as const).map(([k, title, sub]) => (
                  <Pressable
                    key={k}
                    onPress={() => router.push({ pathname: '/browse', params: { type: k } })}
                    accessibilityRole="link"
                    style={({ pressed }) => ({ flex: 1, minHeight: 84, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, gap: 2, opacity: pressed ? 0.7 : 1 })}
                  >
                    <Text style={{ fontSize: 18, fontWeight: '800', color: c.ink }}>{`Browse ${title} ›`}</Text>
                    <Text style={[s.small, { color: c.mute }]}>{sub}</Text>
                  </Pressable>
                ))}
              </View>
            )}
            {!q && auth.email && auth.watchlist.length > 0 && (
              <View style={{ gap: 8 }}>
                <Text style={[s.h2, { color: c.ink, marginBottom: 0 }]}>Your watchlist</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {auth.watchlist.map((w) => <Chip key={w.symbol} label={`★ ${w.symbol} · ${w.name}`} onPress={() => open(w.symbol)} />)}
                </View>
              </View>
            )}
            {!q && <MarketToday />}
            {!q && recent.length > 0 && (
              <View style={{ gap: 8 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={[s.h2, { color: c.ink, marginBottom: 0 }]}>Recently viewed</Text>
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
              <Pressable onPress={() => router.push('/compare')} accessibilityRole="link" style={{ minHeight: 44, justifyContent: 'center', marginTop: 8 }}>
                <Text style={[s.label, { color: c.ink, textDecorationLine: 'underline' }]}>Compare two stocks side by side</Text>
              </Pressable>
            )}
            {loading && <ActivityIndicator color={c.accent} />}
            {error ? <Body muted>{error}</Body> : null}
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onHoverIn={() => prefetchStock(item.symbol)} onPressIn={() => prefetchStock(item.symbol)} onPress={() => open(item.symbol)}
            accessibilityRole="button"
            style={({ pressed }) => ({ paddingVertical: 14, borderBottomWidth: 1, borderColor: c.line, opacity: pressed ? 0.6 : 1, flexDirection: 'row', gap: 12, alignItems: 'center' })}
          >
            <Text style={{ fontSize: 17, fontWeight: '800', color: c.ink, minWidth: 72 }}>{item.symbol}</Text>
            <Text style={[s.body, { color: c.ink, flex: 1 }]} numberOfLines={1}>{item.name}</Text>
            <Text style={[s.small, { color: c.mute, borderWidth: 1, borderColor: c.line, borderRadius: 10, paddingHorizontal: 8 }]}>{isEtf(item) ? 'ETF' : 'Stock'}</Text>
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
