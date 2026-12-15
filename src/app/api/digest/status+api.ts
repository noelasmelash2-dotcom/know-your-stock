import { digestEnabled } from '@/lib/digest';

export function GET() {
  return Response.json({ enabled: digestEnabled() }, { headers: { 'Cache-Control': 'public, s-maxage=300' } });
}
