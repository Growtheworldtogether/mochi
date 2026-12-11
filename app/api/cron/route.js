import { fromPhone } from '@/lib/api';
import { runReminders } from '@/lib/reminders';
import { putSettings } from '@/lib/settings';
import { supplyAlerts } from '@/lib/supplies';
import { publish } from '@/lib/reminders';
import { quiet } from '@/lib/reminders';

export const dynamic = 'force-dynamic';

/** cron-job.org calls this every minute. It sends whatever reminders are due. */
export async function GET(request) {
  const c = await fromPhone(request);
  if (c.error) return c.error;
  const sent = await runReminders(c.s, c.now, c.origin);
  // Running-low alerts go out in the daytime only.
  let low = 0;
  if (!quiet(c.now, c.s) && c.now.hour >= 9 && c.now.hour < 21) {
    low = await supplyAlerts(c.s, c.now, (x) => publish({
      title: `${c.s.kitten_name}: ${x.name} running low`,
      message: `${x.text}${x.on ? `, until about ${x.on}` : ''}. Time to buy more.`,
      priority: x.left <= 2 ? 4 : 3, tags: ['shopping_cart'], click: `${c.origin}/food`,
    }, c.s));
  }
  await putSettings({ last_cron: c.now.toUTC().toISO() });
  return Response.json({ ok: true, sent, low });
}

export const POST = GET;
