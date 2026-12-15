// "Stock of the day": one well-known company and one quick question about its
// real numbers, every day. Answering on back-to-back days builds a streak
// (the habit loop that Duolingo's streaks use). Kept on this device only.
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Heading, s } from '@/components/ui';
import { getStock, prefetchStock } from '@/lib/api';
import { STOCK_GROUPS } from '@/lib/catalog';
import { figures, pct, riskScore } from '@/lib/explain';
import { load, save } from '@/lib/storage';
import { useColors } from '@/lib/theme';
import type { StockData } from '@/lib/types';

type Quiz = { q: string; options: string[]; answer: number; why: string };
type Streak = { last: string; days: number; best: number; answered?: string };
const KEY = 'kys.lesson';

const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayNumber = () => Math.floor(new Date(`${localDay()}T00:00:00Z`).getTime() / 864e5);
const PICKS = STOCK_GROUPS.flatMap((g) => g.items);

/** The questions we can ask, built from the stock's live numbers. */
function quizzes(d: StockData): Quiz[] {
  const f = figures(d);
  const out: Quiz[] = [];
  if (f.pe != null && f.pe > 0) {
    const high = f.pe > 25;
    out.push({
      q: `${d.name} has a P/E ratio of ${f.pe.toFixed(1)}. Is that high or low?`,
      options: ['High', 'Low'], answer: high ? 0 : 1,
      why: `P/E means how many dollars you pay for $1 of yearly profit. The US market is usually around 20–25, so ${f.pe.toFixed(1)} is ${high ? 'on the high side: investors expect strong growth' : 'on the low side: cheaper per dollar of profit'}.`,
    });
  }
  if (f.netMargin != null) {
    const profit = f.netMargin > 0;
    out.push({
      q: `Is ${d.name} making a profit right now?`,
      options: ['Yes', 'No'], answer: profit ? 0 : 1,
      why: profit ? `Yes: it keeps about ${Math.round(f.netMargin)} cents of profit from every $1 of sales (its net profit margin).` : 'No: its net profit margin is negative, so it spends more than it earns right now.',
    });
  }
  out.push({
    q: `Does ${d.name} pay a dividend?`,
    options: ['Yes', 'No'], answer: f.divYield && f.divYield > 0 ? 0 : 1,
    why: f.divYield && f.divYield > 0 ? `Yes: about ${pct(f.divYield, 2)} of the share price each year, paid in cash to shareholders.` : 'No: any gain would come only from the share price going up.',
  });
  const r = riskScore(d);
  out.push({
    q: `How bumpy is ${d.name}'s stock, based on its numbers?`,
    options: ['Steady', 'Medium', 'Bumpy'], answer: r.step - 1,
    why: `Our risk meter says ${r.level.toLowerCase()}. ${r.text}`,
  });
  if (f.ret52 != null) {
    out.push({
      q: `Did ${d.name}'s share price go up or down over the past year?`,
      options: ['Up', 'Down'], answer: f.ret52 >= 0 ? 0 : 1,
      why: `It is ${f.ret52 >= 0 ? 'up' : 'down'} ${pct(Math.abs(f.ret52))} over 52 weeks. Past moves don't predict future ones.`,
    });
  }
  return out;
}

export function DailyLesson() {
  const c = useColors();
  const n = dayNumber();
  const pick = PICKS[n % PICKS.length];
  const [data, setData] = useState<StockData | null>(null);
  const [streak, setStreak] = useState<Streak>({ last: '', days: 0, best: 0 });
  const [choice, setChoice] = useState<number | null>(null);

  useEffect(() => {
    const st = load<Streak>(KEY, { last: '', days: 0, best: 0 });
    setStreak(st);
    if (st.answered === localDay()) setChoice(-1); // already done today
    getStock(pick.symbol).then(setData).catch(() => {});
  }, [pick.symbol]);

  if (!data) return null;
  const list = quizzes(data);
  const quiz = list[n % list.length];
  const today = localDay();
  const yesterday = localDay(new Date(Date.now() - 864e5));
  const alive = streak.last === today || streak.last === yesterday;
  const days = alive ? streak.days : 0;

  const answer = (i: number) => {
    if (choice != null) return;
    setChoice(i);
    const next = streak.last === today ? streak.days : streak.last === yesterday ? streak.days + 1 : 1;
    const st = { last: today, days: next, best: Math.max(streak.best, next), answered: today };
    setStreak(st);
    save(KEY, st);
  };
  const done = choice != null;
  const right = choice === quiz.answer;

  return (
    <View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <Heading>Stock of the day</Heading>
        <Text style={[s.label, { color: days ? c.risk : c.mute, marginBottom: 12 }]}>{days ? `${days}-day streak` : 'Start a streak'}</Text>
      </View>
      <View style={{ borderRadius: 12, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, padding: 16, gap: 10 }}>
        <Pressable onHoverIn={() => prefetchStock(pick.symbol)} onPress={() => router.push({ pathname: '/stock/[symbol]', params: { symbol: pick.symbol } })} accessibilityRole="link">
          <Text style={[s.small, { color: c.mute }]}>{`${pick.symbol} · ${pick.blurb}`}</Text>
          <Text style={{ fontSize: 18, fontWeight: '800', color: c.ink }}>{`${pick.name} ›`}</Text>
        </Pressable>
        <Text style={[s.body, { color: c.ink, fontWeight: '600' }]}>{quiz.q}</Text>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {quiz.options.map((o, i) => {
            const isAnswer = done && i === quiz.answer;
            const isWrongPick = done && i === choice && !right;
            return (
              <Pressable
                key={o}
                onPress={() => answer(i)}
                disabled={done}
                accessibilityRole="button"
                style={{ flexGrow: 1, minHeight: 44, paddingHorizontal: 16, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center',
                  borderColor: isAnswer ? c.up : isWrongPick ? c.down : c.line, backgroundColor: isAnswer ? c.up : isWrongPick ? c.down : c.bg }}
              >
                <Text style={[s.label, { color: isAnswer || isWrongPick ? c.bg : c.ink }]}>{o}</Text>
              </Pressable>
            );
          })}
        </View>
        {done ? (
          <Text style={[s.body, { color: c.ink }]}>
            {choice === -1 ? '' : right ? 'Correct! ' : 'Not quite. '}{quiz.why}
          </Text>
        ) : (
          <Text style={[s.small, { color: c.mute }]}>One question a day. Answer on back-to-back days to keep your streak going.</Text>
        )}
        {done && streak.best > 1 ? <Text style={[s.small, { color: c.mute }]}>{`Best streak: ${streak.best} days. Come back tomorrow for a new stock.`}</Text> : null}
      </View>
    </View>
  );
}
