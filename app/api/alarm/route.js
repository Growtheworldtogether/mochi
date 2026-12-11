import { fromPhone } from '@/lib/api';
import { alarmDue } from '@/lib/reminders';

export const dynamic = 'force-dynamic';

/** For the iPhone Shortcut: ring is "yes" when the alarm should go off now. Text, because Shortcuts compares text easily. */
export async function GET(request) {
  const c = await fromPhone(request);
  if (c.error) return c.error;
  const it = await alarmDue(c.s, c.now);
  return Response.json(it ? { ring: 'yes', title: `${c.s.kitten_name}: ${it.name}`, late: it.lateMin } : { ring: 'no' });
}
