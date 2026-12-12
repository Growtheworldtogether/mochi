import { cache } from 'react';
import { q } from './db.js';
import { pretty } from './time.js';

/** Every task with its times, in list order. */
export const allTasks = cache(async () => {
  const [tasks, slots] = await Promise.all([q('SELECT * FROM tasks ORDER BY sort, id'), q('SELECT * FROM task_slots ORDER BY at, id')]);
  for (const t of tasks) {
    t.active = !!t.active;
    t.alarm = !!t.alarm;
    t.repeat_until_done = !!t.repeat_until_done;
    t.slots = slots.filter((s) => s.task_id === t.id);
  }
  return tasks;
});

export function scheduleText(t) {
  const times = t.slots.map((s) => pretty(s.at)).join(', ');
  return (t.every_days <= 1 ? 'Daily' : `Every ${t.every_days} days`) + (times ? ` · ${times}` : '');
}

export function ageText(t) {
  const parts = [];
  if (t.from_weeks != null || t.to_weeks != null) {
    parts.push(t.from_weeks == null ? `Until ${t.to_weeks} weeks old` : t.to_weeks == null ? `From ${t.from_weeks} weeks old` : `${t.from_weeks} to ${t.to_weeks} weeks old`);
  }
  if (t.from_days != null || t.to_days != null) {
    // Stored as days since she came home (0 = that day); shown as day numbers (day 1 = that day).
    const a = (t.from_days ?? 0) + 1;
    parts.push(t.to_days == null ? `From day ${a} home` : `Days ${a} to ${t.to_days} home`);
  }
  return parts.join(', ') || null;
}

export const CATEGORIES = { meal: 'Meal', litter: 'Litter', water: 'Water', grooming: 'Grooming', play: 'Play', health: 'Health', care: 'Other care' };
