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

/** Days since she came home: 0 on the day itself. Unknown counts as settled in (100). */
export function daysHome(s, day) {
  if (!s.came_home) return 100;
  return Math.max(0, Math.round(day.startOf('day').diff(DateTime.fromISO(s.came_home, { zone: day.zoneName }).startOf('day'), 'days').days));
}

/** Whether a task applies at this age (weeks) and, if given, this many days home. */
export function fitsAge(task, w, d = 100) {
  return (task.from_weeks == null || w >= task.from_weeks) && (task.to_weeks == null || w < task.to_weeks)
    && (task.from_days == null || d >= task.from_days) && (task.to_days == null || d < task.to_days);
}

/** Both numbers for a day, for fitsAge. */
export function stage(s, day) {
  return [weeks(s, day), daysHome(s, day)];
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
