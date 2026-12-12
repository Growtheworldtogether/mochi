// Suggestions without AI: a few plain rules about her age, days home, today's list and the health log.
// Each rule has an id, so a dismissed one stays hidden for the rest of that day.
import { DateTime } from 'luxon';
import { q } from './db.js';
import { daysHome, weeks, feedingStage } from './kitten.js';
import { warnings } from './health.js';
import { daysBetween } from './time.js';

const RANK = { alert: 0, action: 1, info: 2 };

export async function suggestions(s, now, list, tasks) {
  const out = [];
  const today = now.toISODate();
  const d = daysHome(s, now);

  const { supplyList } = await import('./supplies.js');
  const [warn, st, wt, overdue, supplies] = await Promise.all([
    warnings(now),
    q('SELECT * FROM health_logs WHERE stool IS NOT NULL ORDER BY logged_on DESC LIMIT 2'),
    q('SELECT * FROM health_logs WHERE weight_g IS NOT NULL ORDER BY logged_on DESC LIMIT 2'),
    q('SELECT * FROM milestones WHERE done_on IS NULL AND due_on IS NOT NULL AND due_on < ? ORDER BY due_on LIMIT 1', [today]),
    supplyList(s, now).catch(() => []),
  ]);

  // Health: the same checks as the Health page.
  for (const w of warn) {
    if (w.level === 'warn') out.push({ id: `health-${w.text.slice(0, 20)}`, level: 'alert', text: w.text, tip: 'Check the Health page' });
  }

  // One soft stool in the last day: common with a new home or food.
  if (st[0] && st[0].stool === 'soft' && daysBetween(st[0].logged_on, today) <= 1 && !(st[1] && ['soft', 'runny'].includes(st[1].stool) && daysBetween(st[1].logged_on, st[0].logged_on) === 1)) {
    out.push({ id: 'soft-once', level: 'info', text: 'A slightly soft stool is common with a new home or new food. Keep fresh water out and log the next one.', tip: 'Soft stool: keep an eye on it' });
  }

  // Slow weekly gain (some, but little).
  if (wt.length === 2) {
    const days = daysBetween(wt[1].logged_on, wt[0].logged_on);
    const gain = wt[0].weight_g - wt[1].weight_g;
    if (days >= 5 && days <= 10 && gain > 0 && gain < Math.round((70 * days) / 7)) {
      out.push({ id: 'slow-gain', level: 'action', text: `She gained ${gain} g in ${days} days. Kittens usually gain around 100 g a week at this age, so check her portions against the food label and mention it to the vet.`, tip: `Slow gain: ${gain} g in ${days} days` });
    }
  }

  // An overdue vet date.
  if (overdue[0]) out.push({ id: `overdue-${overdue[0].id}`, level: 'action', text: `${overdue[0].title} was due ${DateTime.fromISO(overdue[0].due_on).toFormat('LLL d')}. Book it, or move the date in Vet & dates.`, tip: `${overdue[0].title}: overdue` });

  // Evening: play before her last meal so she sleeps.
  const evPlay = list.find((i) => i.name.toLowerCase().includes('play') && i.dueAt.hour >= 20);
  if (now.hour >= 20 && evPlay && !evPlay.done) {
    out.push({ id: 'evening-play', level: 'action', text: 'Play for 15 minutes before her last meal. Hunt, eat, then sleep helps her settle for the night.', tip: '15 min play before her last meal' });
  }

  // First days home.
  if (d <= 3) {
    out.push({ id: 'first-days', level: 'info', text: `Day ${d + 1} home. Keep sitting-room time to 20 to 30 minutes, and bring her back to her room if she sniffs corners: that often means she needs the litter box.`, tip: 'Short sitting-room visits only' });
  }

  // Fewer meals soon.
  const fs = feedingStage(s, tasks, now);
  if (fs.nextOn) {
    const left = Math.round(fs.nextOn.diff(now.startOf('day'), 'days').days);
    if (left >= 0 && left <= 3) out.push({ id: 'meal-change', level: 'info', text: `From ${fs.nextOn.toFormat('LLL d')} she moves to ${fs.nextMeals} meals a day. The Today list changes on its own; keep the daily amount the same, in fewer, larger portions.`, tip: `${fs.nextMeals} meals a day from ${fs.nextOn.toFormat('LLL d')}` });
  }

  // Running low on food or litter.
  try {
    for (const x of supplies) {
      if (x.left !== null && x.left <= 5) out.push({ id: `supply-${x.id}-${x.opened_on}`, level: 'action', text: `${x.name}: ${x.text.toLowerCase()}${x.on ? `, until about ${x.on}` : ''}. Time to buy more.`, tip: `${x.name}: ${x.text.toLowerCase()}` });
    }
  } catch {}

  // This week's age tip.
  const { tipOfTheWeek } = await import('./tips.js');
  const wk = tipOfTheWeek(weeks(s, now));
  if (wk) out.push({ id: `tip-${wk.id}-${weeks(s, now)}`, level: 'info', text: `${wk.title}. ${wk.text}`, tip: wk.title, link: '/dates#tips' });

  // Weigh-in nudge when nothing else is on.
  if (!wt.length && weeks(s, now) < 26) out.push({ id: 'weigh-first', level: 'info', text: 'Weigh her to start her growth record. A kitchen scale works: weigh a bowl, then her sitting in it.', tip: 'Weigh her this week' });

  const hidden = dismissedToday(s, today);
  return out.filter((x) => !hidden.includes(x.id)).sort((a, b) => RANK[a.level] - RANK[b.level]);
}

export function dismissedToday(s, today) {
  try {
    const d = JSON.parse(s.dismissed || '{}');
    return d.date === today ? d.ids || [] : [];
  } catch {
    return [];
  }
}
