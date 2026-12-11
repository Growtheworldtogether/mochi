import { q } from './db.js';
import { pretty } from './time.js';

/** Every task with its times, in list order. */
export async function allTasks() {
  const tasks = await q('SELECT * FROM tasks ORDER BY sort, id');
  const slots = await q('SELECT * FROM task_slots ORDER BY at, id');
  for (const t of tasks) {
    t.active = !!t.active;
    t.alarm = !!t.alarm;
    t.repeat_until_done = !!t.repeat_until_done;
    t.slots = slots.filter((s) => s.task_id === t.id);
  }
  return tasks;
}

export function scheduleText(t) {
  const times = t.slots.map((s) => pretty(s.at)).join(', ');
  return (t.every_days <= 1 ? 'Daily' : `Every ${t.every_days} days`) + (times ? ` · ${times}` : '');
}

export function ageText(t) {
  if (t.from_weeks == null && t.to_weeks == null) return null;
  if (t.from_weeks == null) return `Until ${t.to_weeks} weeks old`;
  if (t.to_weeks == null) return `From ${t.from_weeks} weeks old`;
  return `${t.from_weeks} to ${t.to_weeks} weeks old`;
}

export const CATEGORIES = { meal: 'Meal', litter: 'Litter', water: 'Water', grooming: 'Grooming', play: 'Play', health: 'Health', care: 'Other care' };
