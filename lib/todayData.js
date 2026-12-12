import { DateTime } from 'luxon';
import { one } from './db.js';
import { items, summary, mood, forClient } from './today.js';
import { suggestions } from './suggest.js';
import { allTasks } from './tasks.js';
import { portionPlan, mealText, mealsPerDay } from './food.js';
import { q } from './db.js';

/** Everything the Today screen shows, as plain values. */
export async function todayData(s, now) {
  const list = await items(s, now);
  const sum = summary(list);
  const [m, tips, plan, peopleRow] = await Promise.all([
    one('SELECT * FROM milestones WHERE done_on IS NULL ORDER BY due_on IS NULL, due_on LIMIT 1'),
    allTasks().then((tasks) => suggestions(s, now, list, tasks)),
    mealsPerDay(s, now).then((meals) => portionPlan(s, now, meals)),
    q('SELECT COUNT(*) AS n FROM people'),
  ]);
  let when = null;
  if (m?.due_on) when = m.due_on === now.toISODate() ? 'today' : DateTime.fromISO(m.due_on).toFormat('LLL d');
  const portion = mealText(plan);
  const people = Number(peopleRow[0].n);
  return { items: forClient(list), summary: sum, mood: mood(sum), next: m ? { title: m.title, when } : null, tip: tips[0] ?? null, portion, people };
}
