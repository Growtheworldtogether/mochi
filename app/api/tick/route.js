import { getSettings } from '@/lib/settings';
import { signedIn } from '@/lib/session';
import { nowIn } from '@/lib/time';
import { todayData } from '@/lib/todayData';

export const dynamic = 'force-dynamic';

export async function GET() {
  const s = await getSettings();
  if (!(await signedIn(s))) return Response.json({ ok: false }, { status: 401 });
  return Response.json(await todayData(s, nowIn(s.timezone)));
}
