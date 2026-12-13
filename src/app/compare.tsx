import { BackBar } from '@/components/BackBar';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Body, Card, Heading, s } from '@/components/ui';
import { errorText, getStock } from '@/lib/api';
import { bigMoney, figures, money, num, pct, riskScore } from '@/lib/explain';
import { useColors } from '@/lib/theme';
import type { StockData } from '@/lib/types';

type Line = { label: string; a: string; b: string; better?: 'a' | 'b'; hint: string };

function lines(A: StockData, B: StockData): Line[] {
  const fa = figures(A), fb = figures(B);
  const cmp = (x: number | null, y: number | null, higherIsBetter: boolean) =>
    x == null || y == null || x === y ? undefined : (x > y) === higherIsBetter ? 'a' : 'b';
  const posPE = (n: number | null) => (n != null && n > 0 ? n : null);
  return [
    { label: 'Price', a: money(A.price, A.currency), b: money(B.price, B.currency), hint: 'A higher price alone does not make a stock better or worse.' },
    { label: 'Company size', a: bigMoney(A.marketCapM, A.currency), b: bigMoney(B.marketCapM, B.currency), hint: 'Bigger companies tend to be steadier.' },
    { label: 'Risk', a: riskScore(A).level, b: riskScore(B).level, hint: 'Based on price swings, size, profits and debt.' },
    { label: 'P/E ratio', a: num(posPE(fa.pe)), b: num(posPE(fb.pe)), better: cmp(posPE(fa.pe), posPE(fb.pe), false), hint: 'Lower means cheaper per dollar of profit.' },
    { label: 'Sales growth (1 yr)', a: pct(fa.revGrowth), b: pct(fb.revGrowth), better: cmp(fa.revGrowth, fb.revGrowth, true), hint: 'Higher means the business is growing faster.' },
    { label: 'Profit margin', a: pct(fa.netMargin), b: pct(fb.netMargin), better: cmp(fa.netMargin, fb.netMargin, true), hint: 'Higher means it keeps more of each sale.' },
    { label: 'Dividend yield', a: fa.divYield ? pct(fa.divYield, 2) : 'None', b: fb.divYield ? pct(fb.divYield, 2) : 'None', hint: 'Cash paid to shareholders each year.' },
    { label: 'Debt to equity', a: num(fa.debtEquity, 2), b: num(fb.debtEquity, 2), better: cmp(fa.debtEquity, fb.debtEquity, false), hint: 'Lower means less borrowed money.' },
    { label: '1-year price change', a: pct(fa.ret52), b: pct(fb.ret52), hint: 'Past moves do not predict future ones.' },
  ];
}

export default function Compare() {
  const c = useColors();
  const params = useLocalSearchParams<{ a?: string; b?: string }>();
  const [a, setA] = useState(params.a ?? '');
  const [b, setB] = useState(params.b ?? '');
  const [data, setData] = useState<[StockData, StockData] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const run = async (x = a, y = b) => {
    const X = x.trim().toUpperCase(), Y = y.trim().toUpperCase();
    if (!X || !Y) return;
    setLoading(true); setError('');
    router.setParams({ a: X, b: Y });
    try { setData(await Promise.all([getStock(X), getStock(Y)])); }
    catch (e) { setData(null); setError(errorText(e)); }
    finally { setLoading(false); }
  };

  useEffect(() => { if (params.a && params.b) run(params.a, params.b); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const input = (value: string, set: (v: string) => void, label: string) => (
    <TextInput
      value={value}
      onChangeText={set}
      placeholder={label}
      placeholderTextColor={c.mute}
      autoCapitalize="characters"
      autoCorrect={false}
      onSubmitEditing={() => run()}
      accessibilityLabel={label}
      style={{ flex: 1, fontSize: 17, minHeight: 50, borderWidth: 1, borderColor: c.line, borderRadius: 12, paddingHorizontal: 14, color: c.ink, backgroundColor: c.card }}
    />
  );

  return (
    <View style={{ flex: 1 }}>
    <BackBar title="Compare" />
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48, maxWidth: 760, width: '100%', alignSelf: 'center', gap: 12 }}>
      <Stack.Screen options={{ title: 'Compare' }} />
      <Text style={{ fontSize: 32, lineHeight: 36, fontWeight: '800', color: c.ink, letterSpacing: -0.5 }}>Compare two stocks</Text>
      <Body muted>Enter two tickers, like KO and PEP, to see them side by side.</Body>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        {input(a, setA, 'First ticker')}
        <Text style={[s.label, { color: c.mute }]}>vs</Text>
        {input(b, setB, 'Second ticker')}
      </View>
      <Pressable
        onPress={() => run()}
        accessibilityRole="button"
        style={{ minHeight: 48, borderRadius: 12, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}
      >
        <Text style={[s.label, { color: c.onAccent }]}>Compare</Text>
      </Pressable>

      {loading && <ActivityIndicator color={c.accent} />}
      {error ? <Body muted>{error}</Body> : null}

      {data && !loading && (
        <>
          <Heading>{`${data[0].symbol} vs ${data[1].symbol}`}</Heading>
          <Card>
            <View style={{ flexDirection: 'row', paddingBottom: 8, borderBottomWidth: 1, borderColor: c.line }}>
              <View style={{ flex: 1.3 }} />
              {data.map((d) => (
                <Text key={d.symbol} style={[s.label, { flex: 1, textAlign: 'right', color: c.ink }]} numberOfLines={1}>{d.symbol}</Text>
              ))}
            </View>
            {lines(data[0], data[1]).map((l) => (
              <View key={l.label} style={{ paddingVertical: 10, borderBottomWidth: 1, borderColor: c.line, gap: 2 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={[s.small, { flex: 1.3, color: c.ink, fontWeight: '700' }]}>{l.label}</Text>
                  {(['a', 'b'] as const).map((k) => (
                    <Text
                      key={k}
                      style={[s.body, { flex: 1, textAlign: 'right', fontWeight: '800', color: l.better === k ? c.up : c.ink }]}
                    >
                      {l[k]}{l.better === k ? ' ✓' : ''}
                    </Text>
                  ))}
                </View>
                <Text style={[s.small, { color: c.mute }]}>{l.hint}</Text>
              </View>
            ))}
            <Text style={[s.small, { color: c.mute }]}>✓ marks the stronger number on that line. It is not a recommendation.</Text>
          </Card>
        </>
      )}
    </ScrollView>
    </View>
  );
}
