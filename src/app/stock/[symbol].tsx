import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Platform, Pressable, RefreshControl, ScrollView, Text, View, type ScrollViewInstance } from 'react-native';
import { BackBar } from '@/components/BackBar';
import { SaveButton } from '@/components/SaveButton';
import { ShareButton } from '@/components/ShareButton';
import { NewsList } from '@/components/news';
import { PriceChart, type Scrub } from '@/components/PriceChart';
import { Anchor, AnchorContext, AtAGlance, JumpBar, KeyStats, Skeleton } from '@/components/stockLayout';
import { FairValue, Peers, Performance, ProfitHistory, Scorecard } from '@/components/research';
import { Body, Bullets, Card, Expandable, Heading, LevelPicker, MetricRow, RangeBar, RiskMeter, s } from '@/components/ui';
import { errorText, getAbout, getInsights, getNews, getStock, peek, stockPath, type About } from '@/lib/api';
import { knownEtf } from '@/lib/catalog';
import { GLOSSARY } from '@/lib/glossary';
import { addRecent } from '@/lib/storage';
import { advanced, beginner, ETF_CHECKLIST, etfBeginner, etfRows, figures, intermediate, money, pct, whatToCheck } from '@/lib/explain';
import { useLevel } from '@/lib/level';
import { useColors } from '@/lib/theme';
import type { Insights, NewsItem, StockData } from '@/lib/types';

export default function StockScreen() {
  const { symbol } = useLocalSearchParams<{ symbol: string }>();
  const c = useColors();
  const { level } = useLevel();
  // Draw at once from any copy we already have (from a hover, the homepage, or an earlier visit).
  // (On the website the first draw must match the server's, so the copy is applied right after.)
  const [data, setData] = useState<StockData | null>(() => (Platform.OS === 'web' ? null : peek<StockData>(stockPath(symbol)) ?? null));
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [scrub, setScrub] = useState<Scrub>(null);
  const [move, setMove] = useState<{ change: number; changePct: number; label: string } | null>(null);
  const [nextEarnings, setNextEarnings] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const scroller = useRef<ScrollViewInstance>(null);
  const spots = useRef<Record<string, number>>({});
  const anchors = useMemo(() => ({ set: (id: string, y: number) => { spots.current[id] = y; } }), []);
  const jump = (id: string) => { const y = spots.current[id]; if (y != null) scroller.current?.scrollTo({ y: Math.max(0, y - 8), animated: true }); };

  const load = useCallback(async () => {
    setError('');
    try { setData(await getStock(symbol)); } catch (e) { if (!peek(stockPath(symbol))) setError(errorText(e)); }
  }, [symbol]);

  useEffect(() => { setData(peek<StockData>(stockPath(symbol)) ?? null); setScrub(null); setMove(null); load(); }, [load, symbol]);
  // Keep the price live while the page is open.
  useEffect(() => { const t = setInterval(load, 30_000); return () => clearInterval(t); }, [load]);
  useEffect(() => {
    let live = true;
    setNextEarnings(null);
    getInsights(symbol).then((x) => live && setNextEarnings(x.nextEarnings?.date ?? null)).catch(() => {});
    return () => { live = false; };
  }, [symbol]);
  useEffect(() => {
    if (!data) return;
    addRecent({ symbol: data.symbol, name: data.name });
    if (Platform.OS === 'web') document.title = `${data.symbol} ${money(data.price, data.currency)} · ${data.name} | Know Your Stock`;
  }, [data]);
  const refresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  if (!data) {
    return (
      <View style={{ flex: 1 }}>
        <BackBar title={symbol} />
        <Stack.Screen options={{ title: symbol }} />
        {error ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 }}>
            <Body>{error}</Body>
            <Pressable onPress={load} accessibilityRole="button" style={{ minHeight: 44, paddingHorizontal: 18, justifyContent: 'center', borderRadius: 10, backgroundColor: c.ink }}>
              <Text style={[s.label, { color: c.bg }]}>Try again</Text>
            </Pressable>
          </View>
        ) : <Skeleton />}
      </View>
    );
  }

  const f = figures(data);
  const fmt = (n: number) => money(n, data.currency);
  // What the big number and the line under it show: the point being dragged,
  // else the move over the chosen chart range, else today's move.
  const shownPrice = scrub ? scrub.price : data.price;
  const delta = scrub
    ? { change: scrub.change, pct: scrub.changePct, label: new Date(scrub.time).toLocaleString(undefined, move?.label === '1D' || move?.label === '1W' ? { weekday: 'short', hour: 'numeric', minute: '2-digit' } : { month: 'short', day: 'numeric', year: 'numeric' }) }
    : move && move.label !== '1D'
      ? { change: move.change, pct: move.changePct, label: `past ${({ '1W': 'week', '1M': 'month', '3M': '3 months', '1Y': 'year', '5Y': '5 years' } as Record<string, string>)[move.label] ?? move.label}` }
      : data.change != null ? { change: data.change, pct: data.changePct ?? 0, label: 'today' } : null;
  const up = (delta?.change ?? 0) >= 0;
  const jumps = [
    { id: 'score', label: data.kind === 'etf' ? 'Overview' : 'Scorecard' },
    ...(data.kind === 'stock' ? [{ id: 'fair', label: 'Fair price' }] : []),
    level === 'beginner' ? { id: 'perf', label: 'Price moves' } : { id: 'numbers', label: 'Key numbers' },
    { id: 'news', label: 'News' },
    ...(data.kind === 'stock' ? [{ id: 'peers', label: 'Similar' }] : []),
  ];

  return (
    <AnchorContext.Provider value={anchors}>
    <View style={{ flex: 1 }}>
    <BackBar
      title={scrolled ? `${data.symbol}  ${money(data.price, data.currency)}` : undefined}
      right={<View style={{ flexDirection: 'row', gap: 8 }}><ShareButton data={data} /><SaveButton symbol={data.symbol} name={data.name} /></View>}
    />
    <ScrollView
      ref={scroller}
      onScroll={(e) => setScrolled(e.nativeEvent.contentOffset.y > 160)}
      scrollEventThrottle={32}
      contentContainerStyle={{ padding: 16, paddingBottom: 48, maxWidth: 760, width: '100%', alignSelf: 'center' }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.accent} />}
    >
      <Stack.Screen options={{ title: data.symbol }} />
      <Text style={[s.label, { color: c.mute }]}>{[data.symbol, data.exchange, data.industry].filter(Boolean).join(' · ')}</Text>
      <Text style={{ fontSize: 26, lineHeight: 30, fontWeight: '800', color: c.ink, letterSpacing: -0.3 }}>{data.name}</Text>

      <Text style={{ fontSize: 42, fontWeight: '800', color: c.ink, letterSpacing: -0.8, marginTop: 10 }}>{money(shownPrice, data.currency)}</Text>
      {delta ? (
        <Text style={{ fontSize: 16, fontWeight: '700', color: up ? c.up : c.down }}>
          {`${up ? '▲' : '▼'} ${money(Math.abs(delta.change), data.currency)} (${pct(Math.abs(delta.pct), 2)}) `}
          <Text style={{ color: c.mute, fontWeight: '600' }}>{delta.label}</Text>
        </Text>
      ) : null}
      <Text style={[s.small, { color: c.mute, fontSize: 13 }]}>
        {data.price == null
          ? 'Live price not available for this listing on the current data plan.'
          : `Live price as of ${new Date(data.quoteTime ?? data.fetchedAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}, ${new Date(data.quoteTime ?? data.fetchedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}. Updates every 30 seconds.`}
      </Text>

      <PriceChart symbol={data.symbol} onScrub={setScrub} onRangeMove={setMove} />
      <KeyStats data={data} nextEarnings={nextEarnings} />
      <JumpBar items={jumps} onJump={jump} />

      <AboutCompany name={data.name} />
      {data.kind === 'stock' && <AtAGlance data={data} />}

      <View style={{ marginTop: 18 }}><LevelPicker /></View>

      {data.kind === 'etf' ? (
        <>
          <Anchor id="score" />
          <Fund data={data} />
        </>
      ) : (
        <>
          {level === 'beginner' && <Beginner data={data} />}
          {level === 'intermediate' && <Intermediate data={data} />}
          {level === 'advanced' && <Advanced data={data} />}
        </>
      )}

      <Anchor id="perf" />
      <Performance data={data} level={level} />

      <Pressable
        onPress={() => router.push({ pathname: '/compare', params: { a: data.symbol } })}
        accessibilityRole="link"
        style={{ minHeight: 48, marginTop: 20, borderRadius: 12, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center' }}
      >
        <Text style={[s.label, { color: c.ink }]}>{`Compare ${data.symbol} with another stock`}</Text>
      </Pressable>

      <Anchor id="news" />
      <News symbol={data.symbol} />

      <Anchor id="peers" />
      {data.kind === 'stock' && <Peers symbol={data.symbol} />}

      {f.lo52 != null && f.hi52 != null && data.price != null && (
        <>
          <Heading>Where the price sits this year</Heading>
          <Card>
            <Body muted>The marker shows today's price between its lowest and highest of the past 52 weeks.</Body>
            <RangeBar low={f.lo52} high={f.hi52} now={data.price} fmt={fmt} />
          </Card>
        </>
      )}

      <Text style={[s.small, { color: c.mute, marginTop: 28 }]}>
        For education only, not financial advice. Prices and company data from Finnhub; chart history from Yahoo Finance. Explanations are generated from these numbers by simple rules.
      </Text>
    </ScrollView>
    </View>
    </AnchorContext.Provider>
  );
}

function Beginner({ data }: { data: StockData }) {
  const b = beginner(data);
  return (
    <>
      <Heading>In plain English</Heading>
      <Card><Bullets items={b.summary} /></Card>
      <Heading>How risky is it?</Heading>
      <Card>
        <RiskMeter step={b.risk.step} label={b.risk.level} />
        <Body>{b.risk.text}</Body>
      </Card>
      <Anchor id="score" />
      <Scorecard data={data} />
      <Anchor id="fair" />
      <FairValue data={data} level="beginner" />
      <NextEarnings symbol={data.symbol} />
      <Heading>Good to know</Heading>
      <Card><Bullets items={b.tips} /></Card>
      <Heading>Ask yourself</Heading>
      <Card><Bullets items={b.questions} /></Card>
      <Heading>Words to know</Heading>
      <Card>
        {GLOSSARY.map((g) => (
          <Expandable key={g.term} title={g.term}><Body>{g.meaning}</Body></Expandable>
        ))}
      </Card>
    </>
  );
}

function Intermediate({ data }: { data: StockData }) {
  const rows = intermediate(data);
  return (
    <>
      <Anchor id="score" />
      <Scorecard data={data} />
      <Anchor id="fair" />
      <FairValue data={data} level="intermediate" />
      <Anchor id="numbers" />
      <Heading>Key numbers, explained</Heading>
      <Card>{rows.map((r, i) => <MetricRow key={r.label} row={r} last={i === rows.length - 1} />)}</Card>
      <AnalystsAndEarnings symbol={data.symbol} detailed={false} />
      <ProfitHistory data={data} />
    </>
  );
}

function Advanced({ data }: { data: StockData }) {
  const groups = advanced(data);
  return (
    <>
      <Anchor id="score" />
      <Scorecard data={data} />
      <Anchor id="fair" />
      <FairValue data={data} level="advanced" />
      <Anchor id="numbers" />
      {groups.map((g) => (
        <View key={g.title}>
          <Heading>{g.title}</Heading>
          <Card>{g.rows.map((r, i) => <MetricRow key={r.label} row={r} last={i === g.rows.length - 1} />)}</Card>
        </View>
      ))}
      <AnalystsAndEarnings symbol={data.symbol} detailed />
      <ProfitHistory data={data} />
      <Heading>What to check next</Heading>
      <Card><Bullets items={whatToCheck(data)} /></Card>
    </>
  );
}

function News({ symbol }: { symbol: string }) {
  const c = useColors();
  const [items, setItems] = useState<NewsItem[] | null>(null);
  useEffect(() => {
    let live = true;
    getNews(symbol).then((n) => live && setItems(n)).catch(() => live && setItems([]));
    return () => { live = false; };
  }, [symbol]);
  if (!items || items.length === 0) return null;
  return (
    <>
      <Heading>In the news</Heading>
      <NewsList items={items} symbol={symbol} />
      <Text style={[s.small, { color: c.mute, marginTop: 8 }]}>Headlines from the past two weeks. News can move a price fast, in either direction.</Text>
    </>
  );
}

function AboutCompany({ name }: { name: string }) {
  const c = useColors();
  const [about, setAbout] = useState<About | null>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    let live = true;
    setAbout(null);
    getAbout(name).then((a) => live && setAbout(a)).catch(() => {});
    return () => { live = false; };
  }, [name]);
  if (!about) return null;
  return (
    <View style={{ marginTop: 18 }}>
      <Card title="About the company">
        <Text style={[s.body, { color: c.ink }]} numberOfLines={more ? undefined : 4}>{about.text}</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <Pressable onPress={() => setMore((m) => !m)} accessibilityRole="button" hitSlop={10}>
            <Text style={[s.small, { color: c.ink, fontWeight: '700' }]}>{more ? 'Show less' : 'Read more'}</Text>
          </Pressable>
          <Pressable onPress={() => Linking.openURL(about.url)} accessibilityRole="link" hitSlop={10}>
            <Text style={[s.small, { color: c.mute, textDecorationLine: 'underline' }]}>Source: Wikipedia</Text>
          </Pressable>
        </View>
      </Card>
    </View>
  );
}

function AnalystsAndEarnings({ symbol, detailed }: { symbol: string; detailed: boolean }) {
  const c = useColors();
  const [d, setD] = useState<Insights | null>(null);
  useEffect(() => {
    let live = true;
    getInsights(symbol).then((x) => live && setD(x)).catch(() => {});
    return () => { live = false; };
  }, [symbol]);
  if (!d) return null;
  const r = d.ratings;
  const total = r ? r.buy + r.hold + r.sell : 0;
  const beats = d.earnings.filter((e) => e.actual >= e.estimate).length;
  return (
    <>
      {d.nextEarnings && <NextEarningsCard next={d.nextEarnings} />}
      {r && total > 0 && (
        <>
          <Heading>What analysts say</Heading>
          <Card>
            <View style={{ flexDirection: 'row', height: 14, borderRadius: 7, overflow: 'hidden', backgroundColor: c.line }}>
              <View style={{ flex: r.buy, backgroundColor: c.up }} />
              <View style={{ flex: r.hold, backgroundColor: c.mute }} />
              <View style={{ flex: r.sell, backgroundColor: c.down }} />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={[s.small, { color: c.up, fontWeight: '700' }]}>{r.buy} buy</Text>
              <Text style={[s.small, { color: c.mute, fontWeight: '700' }]}>{r.hold} hold</Text>
              <Text style={[s.small, { color: c.down, fontWeight: '700' }]}>{r.sell} sell</Text>
            </View>
            <Text style={[s.small, { color: c.mute }]}>
              Ratings from {total} Wall Street analysts ({r.period.slice(0, 7)}). Analysts are often wrong, so treat this as one opinion, not a verdict.
            </Text>
          </Card>
        </>
      )}
      {d.earnings.length > 0 && (
        <>
          <Heading>Recent earnings vs expectations</Heading>
          <Card>
            <Body>{`Beat expectations in ${beats} of the last ${d.earnings.length} quarters.`}</Body>
            {detailed &&
              d.earnings.map((e, i) => (
                <MetricRow
                  key={e.label}
                  last={i === d.earnings.length - 1}
                  row={{
                    label: e.label,
                    value: `$${e.actual.toFixed(2)}`,
                    meaning: `Expected $${e.estimate.toFixed(2)} per share${e.surprisePct != null ? `, ${e.surprisePct >= 0 ? '+' : ''}${e.surprisePct.toFixed(1)}% surprise` : ''}`,
                    read: e.actual >= e.estimate ? 'good' : 'watch',
                  }}
                />
              ))}
          </Card>
        </>
      )}
    </>
  );
}

function Fund({ data }: { data: StockData }) {
  const { level } = useLevel();
  const b = etfBeginner(data, knownEtf(data.symbol)?.blurb);
  const rows = etfRows(data);
  return (
    <>
      <Heading>What is this fund?</Heading>
      <Card><Bullets items={b.summary} /></Card>
      <Heading>How risky is it?</Heading>
      <Card>
        <RiskMeter step={b.risk.step} label={b.risk.level} />
        <Body>{b.risk.text}</Body>
      </Card>
      {level === 'beginner' ? (
        <>
          <Heading>Good to know</Heading>
          <Card><Bullets items={b.tips} /></Card>
        </>
      ) : (
        <>
          <Anchor id="numbers" />
          <Heading>Key numbers</Heading>
          <Card>{rows.map((r, i) => <MetricRow key={r.label} row={r} last={i === rows.length - 1} />)}</Card>
          <Heading>Check before you buy</Heading>
          <Card>
            <Bullets items={ETF_CHECKLIST} />
            <Body muted>You can find these on the fund company's own page for this ETF.</Body>
          </Card>
        </>
      )}
    </>
  );
}

// Yahoo Finance and Seeking Alpha show the next earnings date up front: prices often jump on that day.
function NextEarningsCard({ next }: { next: NonNullable<Insights['nextEarnings']> }) {
  const c = useColors();
  const when = new Date(`${next.date}T12:00:00`);
  const days = Math.max(0, Math.round((when.getTime() - Date.now()) / 864e5));
  const time = next.hour === 'bmo' ? ' before the market opens' : next.hour === 'amc' ? ' after the market closes' : '';
  return (
    <>
      <Heading>Next earnings report</Heading>
      <Card>
        <Text style={{ fontSize: 20, fontWeight: '800', color: c.ink }}>
          {when.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
        </Text>
        <Body>
          {`${days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`}${time}. This is when the company shares its latest results, and the price often moves a lot that day.`}
          {next.epsEstimate != null ? ` Analysts expect about $${next.epsEstimate.toFixed(2)} profit per share.` : ''}
        </Body>
      </Card>
    </>
  );
}

function NextEarnings({ symbol }: { symbol: string }) {
  const [d, setD] = useState<Insights | null>(null);
  useEffect(() => {
    let live = true;
    getInsights(symbol).then((x) => live && setD(x)).catch(() => {});
    return () => { live = false; };
  }, [symbol]);
  return d?.nextEarnings ? <NextEarningsCard next={d.nextEarnings} /> : null;
}
