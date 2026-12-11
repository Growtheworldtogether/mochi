import { getSettings } from '@/lib/settings';
import { signedIn } from '@/lib/session';
import { nowIn } from '@/lib/time';
import { slotById, toggle } from '@/lib/today';
import { todayData } from '@/lib/todayData';

export async function POST(request, { params }) {
  const s = await getSettings();
  if (!(await signedIn(s))) return Response.json({ ok: false }, { status: 401 });
  const slot = await slotById((await params).slot);
  if (!slot) return Response.json({ ok: false }, { status: 404 });
  const now = nowIn(s.timezone);
  const justDone = await toggle(slot, now);
  return Response.json({ ...(await todayData(s, now)), justDone });
}
