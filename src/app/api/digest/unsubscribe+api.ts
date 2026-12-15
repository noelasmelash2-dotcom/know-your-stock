import { db, digestEnabled, shell } from '@/lib/digest';

async function remove(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get('token') ?? '';
  if (digestEnabled() && /^[a-f0-9]{64}$/.test(token)) await db().from('digest_subscribers').delete().eq('token', token);
  return new Response(shell(url.origin, 'Unsubscribed', '<p style="font-size:16px">You won\'t get the weekly email any more.</p>'), {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}

export const GET = remove;
export const POST = remove; // one-click unsubscribe from mail apps
