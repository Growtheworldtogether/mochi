import { DateTime } from 'luxon';

export function birth(s, tz) {
  return s.kitten_birth ? DateTime.fromISO(s.kitten_birth, { zone: tz }).startOf('day') : null;
}

/** Whole weeks old on that day. Unknown birth date counts as 8 weeks. */
export function weeks(s, day) {
  const b = birth(s, day.zoneName);
  if (!b) return 8;
  return Math.floor(Math.max(0, Math.round(day.startOf('day').diff(b, 'days').days)) / 7);
}

export function ageText(s, now) {
  const b = birth(s, now.zoneName);
  if (!b) return 'Age not set';
  const days = Math.round(now.startOf('day').diff(b, 'days').days);
  if (days < 7 * 26) {
    const w = Math.floor(days / 7);
    return `${w} ${w === 1 ? 'week' : 'weeks'} old`;
  }
  const months = Math.floor(now.diff(b, 'months').months);
  return months < 24 ? `${months} months old` : `${Math.floor(months / 12)} years old`;
}

export function fitsAge(task, w) {
  return (task.from_weeks == null || w >= task.from_weeks) && (task.to_weeks == null || w < task.to_weeks);
}

/** The meal plan for her age now, and when the next one starts. tasks: with .slots */
export function feedingStage(s, tasks, now) {
  const w = weeks(s, now);
  const meals = tasks.filter((t) => t.category === 'meal' && t.active);
  const cur = meals.find((t) => fitsAge(t, w));
  const next = meals.filter((t) => t.from_weeks != null && t.from_weeks > w).sort((a, b) => a.from_weeks - b.from_weeks)[0];
  const b = birth(s, now.zoneName);
  return {
    meals: cur ? cur.slots.length : 0,
    nextMeals: next ? next.slots.length : null,
    nextOn: next && b ? b.plus({ weeks: next.from_weeks }) : null,
  };
}
