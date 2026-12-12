import { fromPhone } from '@/lib/api';
import { alarmDue } from '@/lib/reminders';

export const dynamic = 'force-dynamic';

/**
 * For the iPhone Shortcut. "ring" is only there when the alarm should go off now, so the Shortcut's
 * "If Dictionary Value has any value" is all it needs (Shortcuts offers no "is" for dictionary values).
 */
export async function GET(request) {
  const c = await fromPhone(request);
  if (c.error) return c.error;
  const it = await alarmDue(c.s, c.now);
  // Plain text for the iPhone Shortcut: just "yes" or "no", which Shortcuts can compare with "contains".
  if (new URL(request.url).searchParams.get('format') === 'text') {
    return new Response(it ? 'yes' : 'no', { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
  }
  return Response.json(it ? { ring: 'yes', title: `${c.s.kitten_name}: ${it.name}`, late: it.lateMin } : { quiet: 'nothing late' });
}
