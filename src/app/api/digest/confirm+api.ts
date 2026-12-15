import { db, digestEnabled, shell } from '@/lib/digest';

const page = (origin: string, title: string, text: string, status = 200) =>
  new Response(shell(origin, title, `<p style="font-size:16px">${text}</p><p><a href="${origin}" style="color:#0a8f4e;font-weight:700">Back to Know Your Stock</a></p>`), {
    status, headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });

export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get('token') ?? '';
  if (!digestEnabled() || !/^[a-f0-9]{64}$/.test(token)) return page(url.origin, 'Link not valid', 'This link is not valid any more.', 400);
  const { data } = await db().from('digest_subscribers').update({ confirmed: true }).eq('token', token).select('id');
  return data?.length
    ? page(url.origin, "You're in", 'Your first weekly email arrives Monday morning. Every email has a one-click unsubscribe link.')
    : page(url.origin, 'Link not valid', 'This link is not valid any more.', 400);
}
