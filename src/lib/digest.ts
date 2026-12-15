// Server-only: the weekly "what changed" email. Subscribers are kept in
// Supabase (table digest_subscribers, see supabase/schema.sql) and emails go
// out through Resend. Everything here is off until these are set in Vercel:
//   SUPABASE_URL (or EXPO_PUBLIC_SUPABASE_URL), SUPABASE_SERVICE_ROLE_KEY,
//   RESEND_API_KEY, EMAIL_FROM, CRON_SECRET
import { createClient } from '@supabase/supabase-js';
import { finnhub } from './finnhub';
import { scorecard } from './scores';
import { loadStock } from './stockData';

export type Subscriber = { id: string; email: string; symbols: string[]; token: string; confirmed: boolean; last_grades: Record<string, Record<string, string>> | null };

const env = (k: string) => process.env[k]?.trim() || '';
export const digestEnabled = () =>
  !!((env('SUPABASE_URL') || env('EXPO_PUBLIC_SUPABASE_URL')) && env('SUPABASE_SERVICE_ROLE_KEY') && env('RESEND_API_KEY') && env('EMAIL_FROM'));

export function db() {
  return createClient(env('SUPABASE_URL') || env('EXPO_PUBLIC_SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function sendEmail(to: string, subject: string, html: string, unsubscribeUrl?: string) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env('EMAIL_FROM'), to: [to], subject, html,
      ...(unsubscribeUrl ? { headers: { 'List-Unsubscribe': `<${unsubscribeUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } } : {}),
    }),
  });
  if (!res.ok) throw new Error(`resend ${res.status}`);
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const pct = (n: number) => `${n >= 0 ? '+' : '−'}${Math.abs(n).toFixed(1)}%`;

export function shell(origin: string, title: string, inner: string, unsubscribeUrl?: string) {
  return `<!doctype html><html><body style="margin:0;background:#f5f6f8;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#0f1115">
<div style="max-width:560px;margin:0 auto;padding:24px 16px">
<p style="font-weight:800;color:#0a8f4e;margin:0 0 6px">KNOW YOUR STOCK</p>
<h1 style="font-size:24px;margin:0 0 16px">${esc(title)}</h1>
${inner}
<p style="font-size:13px;color:#6b7280;margin-top:24px">For education only, not financial advice.<br><a href="${origin}" style="color:#6b7280">${esc(origin.replace(/^https?:\/\//, ''))}</a>${unsubscribeUrl ? ` · <a href="${unsubscribeUrl}" style="color:#6b7280">Unsubscribe</a>` : ''}</p>
</div></body></html>`;
}

type Line = { symbol: string; name: string; week: number | null; price: number | null; grades: Record<string, string>; changes: string[]; earnings: string | null };

async function line(sym: string, before: Record<string, string> | undefined, today: string, inTwoWeeks: string): Promise<Line | null> {
  try {
    const d = await loadStock(sym);
    const grades: Record<string, string> = {};
    for (const f of scorecard(d)) grades[f.label] = f.grade;
    const changes = before
      ? Object.keys(grades).filter((k) => before[k] && before[k] !== grades[k]).map((k) => `${k} ${before[k]} → ${grades[k]}`)
      : [];
    const cal = await finnhub<{ earningsCalendar?: { date: string }[] }>('/calendar/earnings', { symbol: sym, from: today, to: inTwoWeeks }, 43200).catch(() => ({}) as { earningsCalendar?: { date: string }[] });
    const next = cal.earningsCalendar?.map((e) => e.date).sort()[0] ?? null;
    const week = d.metrics['5DayPriceReturnDaily'];
    return { symbol: sym, name: d.name, price: d.price, week: Number.isFinite(week) ? week : null, grades, changes, earnings: next };
  } catch {
    return null;
  }
}

/** Builds one subscriber's email. Returns the HTML and the grades to remember for next week. */
export async function buildDigest(sub: Subscriber, origin: string) {
  const today = new Date().toISOString().slice(0, 10);
  const inTwoWeeks = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);
  const lines = (await Promise.all(sub.symbols.slice(0, 20).map((s) => line(s, sub.last_grades?.[s], today, inTwoWeeks)))).filter((l): l is Line => !!l);
  const unsub = `${origin}/api/digest/unsubscribe?token=${sub.token}`;
  const rows = lines.map((l) => {
    const tone = l.week == null ? '#6b7280' : l.week >= 0 ? '#0a8f4e' : '#d92d20';
    const notes = [
      l.week == null ? null : `${l.week >= 0 ? 'Up' : 'Down'} ${Math.abs(l.week).toFixed(1)}% this week.`,
      l.changes.length ? `Grade changes: ${l.changes.join(', ')}.` : null,
      l.earnings ? `Reports earnings on ${new Date(`${l.earnings}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}: expect a bigger move that day.` : null,
    ].filter(Boolean).join(' ');
    return `<a href="${origin}/stock/${encodeURIComponent(l.symbol)}" style="display:block;text-decoration:none;color:#0f1115;background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:14px;margin-bottom:10px">
<div style="display:flex;justify-content:space-between"><b>${esc(l.symbol)} · ${esc(l.name)}</b><b style="color:${tone}">${l.week == null ? '' : pct(l.week)}</b></div>
<div style="font-size:15px;color:#374151;margin-top:4px">${esc(notes || 'A quiet week.')}</div></a>`;
  }).join('');
  const html = shell(origin, 'What changed in your watchlist this week', rows || '<p>We could not load your stocks this week.</p>', unsub);
  const remember: Record<string, Record<string, string>> = {};
  for (const l of lines) remember[l.symbol] = l.grades;
  return { html, remember, count: lines.length, unsub };
}
