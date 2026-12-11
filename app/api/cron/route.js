import { fromPhone } from '@/lib/api';
import { runReminders } from '@/lib/reminders';
import { putSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

/** cron-job.org calls this every minute. It sends whatever reminders are due. */
export async function GET(request) {
  const c = await fromPhone(request);
  if (c.error) return c.error;
  const sent = await runReminders(c.s, c.now, c.origin);
  await putSettings({ last_cron: c.now.toUTC().toISO() });
  return Response.json({ ok: true, sent });
}

export const POST = GET;
