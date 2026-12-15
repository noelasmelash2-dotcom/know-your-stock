// Sign up for the weekly watchlist email. Double opt-in: we email a confirm
// link first, so nobody can sign up someone else's address.
import { db, digestEnabled, sendEmail, shell } from '@/lib/digest';

const recent = new Map<string, number[]>(); // simple per-IP limit: 5 sign-ups an hour

export async function POST(request: Request) {
  if (!digestEnabled()) return Response.json({ error: 'not_enabled' }, { status: 503 });
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const hits = (recent.get(ip) ?? []).filter((t) => t > Date.now() - 3600e3);
  if (hits.length >= 5) return Response.json({ error: 'rate_limited' }, { status: 429 });
  recent.set(ip, [...hits, Date.now()]);

  const body = (await request.json().catch(() => ({}))) as { email?: string; symbols?: string[] };
  const email = String(body.email ?? '').trim().toLowerCase();
  const symbols = [...new Set((Array.isArray(body.symbols) ? body.symbols : []).map((s) => String(s).toUpperCase()).filter((s) => /^[A-Z0-9.\-]{1,15}$/.test(s)))].slice(0, 20);
  if (!/^[^\s@]{1,64}@[^\s@]{1,255}\.[a-z]{2,}$/i.test(email)) return Response.json({ error: 'bad_email' }, { status: 400 });
  if (!symbols.length) return Response.json({ error: 'no_symbols' }, { status: 400 });

  const origin = new URL(request.url).origin;
  const sb = db();
  const { data: existing } = await sb.from('digest_subscribers').select('id, token, confirmed').eq('email', email).maybeSingle();
  let token = existing?.token as string | undefined;
  if (existing) {
    await sb.from('digest_subscribers').update({ symbols }).eq('id', existing.id);
    if (existing.confirmed) return Response.json({ status: 'updated' });
  } else {
    token = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');
    const { error } = await sb.from('digest_subscribers').insert({ email, symbols, token, confirmed: false });
    if (error) return Response.json({ error: 'store' }, { status: 500 });
  }
  const confirm = `${origin}/api/digest/confirm?token=${token}`;
  try {
    await sendEmail(email, 'Confirm your weekly stock email', shell(origin, 'One tap to confirm',
      `<p style="font-size:16px">You asked for a weekly email about ${symbols.length} stock${symbols.length > 1 ? 's' : ''} on your watchlist: ${symbols.join(', ')}.</p>
<p><a href="${confirm}" style="display:inline-block;background:#0f1115;color:#fff;text-decoration:none;font-weight:700;padding:12px 18px;border-radius:10px">Yes, send me the weekly email</a></p>
<p style="font-size:14px;color:#6b7280">If this wasn't you, ignore this email and nothing will be sent.</p>`));
  } catch {
    return Response.json({ error: 'email' }, { status: 502 });
  }
  return Response.json({ status: 'confirm_sent' });
}
