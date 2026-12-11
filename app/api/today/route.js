import { DateTime } from 'luxon';
import { fromPhone } from '@/lib/api';
import { items, summary } from '@/lib/today';
import { one } from '@/lib/db';
import { suggestions } from '@/lib/suggest';
import { allTasks } from '@/lib/tasks';

export const dynamic = 'force-dynamic';

/** What the home screen widget shows. */
export async function GET(request) {
  const c = await fromPhone(request);
  if (c.error) return c.error;
  const list = await items(c.s, c.now);
  const tips = await suggestions(c.s, c.now, list, await allTasks());
  const m = await one('SELECT * FROM milestones WHERE done_on IS NULL AND due_on IS NOT NULL ORDER BY due_on LIMIT 1');
  return Response.json({
    name: c.s.kitten_name,
    date: c.now.toISODate(),
    summary: summary(list),
    tip: tips[0]?.tip ?? null,
    pending: list.filter((i) => !i.done).slice(0, 4).map((i) => ({ name: i.name, time: i.dueAt.toFormat('h:mm a'), late: i.state === 'late' })),
    next: m ? { title: m.title, date: DateTime.fromISO(m.due_on).toFormat('LLL d'), days: Math.round(DateTime.fromISO(m.due_on).diff(DateTime.fromISO(c.now.toISODate()), 'days').days) } : null,
  });
}
