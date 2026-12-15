// Runs every Monday (see vercel.json "crons"). Vercel calls it with the
// CRON_SECRET, so nobody else can trigger a mass email.
import { buildDigest, db, digestEnabled, sendEmail, type Subscriber } from '@/lib/digest';

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) return Response.json({ error: 'forbidden' }, { status: 401 });
  if (!digestEnabled()) return Response.json({ error: 'not_enabled' }, { status: 503 });

  const origin = process.env.SITE_URL?.trim() || new URL(request.url).origin;
  const sb = db();
  const { data, error } = await sb.from('digest_subscribers').select('id, email, symbols, token, confirmed, last_grades').eq('confirmed', true).limit(500);
  if (error) return Response.json({ error: 'store' }, { status: 500 });

  let sent = 0, failed = 0;
  for (const sub of (data ?? []) as Subscriber[]) {
    try {
      const d = await buildDigest(sub, origin);
      if (!d.count) continue;
      await sendEmail(sub.email, 'Your watchlist: what changed this week', d.html, d.unsub);
      await sb.from('digest_subscribers').update({ last_grades: d.remember, last_sent: new Date().toISOString() }).eq('id', sub.id);
      sent++;
    } catch {
      failed++;
    }
  }
  return Response.json({ sent, failed });
}
