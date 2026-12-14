// Weigh her from the Today screen: saves today's weight and ticks the weigh task off.
import { getSettings } from '@/lib/settings';
import { signedIn } from '@/lib/session';
import { nowIn } from '@/lib/time';
import { goodWeight, saveLog } from '@/lib/health';
import { tickWeigh } from '@/lib/today';
import { todayData } from '@/lib/todayData';

export async function POST(request) {
  const s = await getSettings();
  const person = await signedIn(s);
  if (!person) return Response.json({ ok: false }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const grams = Number(body.grams);
  if (!goodWeight(grams)) return Response.json({ ok: false, error: 'Enter her weight in whole grams, for example 950.' }, { status: 422 });
  const now = nowIn(s.timezone);
  await saveLog(now.toISODate(), { weight: grams });
  await tickWeigh(s, now, person.name);
  return Response.json({ ...(await todayData(s, now)), justDone: true });
}
