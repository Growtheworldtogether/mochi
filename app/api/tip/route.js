import { getSettings, putSettings } from '@/lib/settings';
import { signedIn } from '@/lib/session';
import { nowIn } from '@/lib/time';
import { dismissedToday } from '@/lib/suggest';
import { todayData } from '@/lib/todayData';

/** Hide a suggestion for the rest of today. */
export async function POST(request) {
  const s = await getSettings();
  if (!(await signedIn(s))) return Response.json({ ok: false }, { status: 401 });
  const { id } = await request.json().catch(() => ({}));
  const now = nowIn(s.timezone);
  const today = now.toISODate();
  const ids = [...new Set([...dismissedToday(s, today), String(id || '').slice(0, 80)])].filter(Boolean);
  await putSettings({ dismissed: JSON.stringify({ date: today, ids }) });
  return Response.json(await todayData({ ...s, dismissed: JSON.stringify({ date: today, ids }) }, now));
}
