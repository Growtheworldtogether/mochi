// How long food and litter will last, and when to warn.
import { DateTime } from 'luxon';
import { daysBetween } from './time.js';

/** Days left, or null if it cannot tell yet. dailyG: grams of this food she eats a day. */
export function daysLeft(sup, today, dailyG) {
  if (!sup.opened_on) return null;
  const used = Math.max(0, daysBetween(sup.opened_on, today));
  if (sup.kind === 'food') {
    const size = sup.item_g && sup.items ? sup.item_g * sup.items : sup.size_g;
    if (!size || !dailyG) return null;
    return Math.max(0, Math.floor((size - dailyG * used) / dailyG));
  }
  const lasts = sup.last_lasted_days || sup.guess_days;
  return lasts ? Math.max(0, lasts - used) : null;
}

/** 5 days ahead to buy more, then 2. Returns the level to warn at now, or null. */
export function warnLevel(sup, left, today) {
  if (left === null) return null;
  const level = left <= 2 ? 2 : left <= 5 ? 5 : null;
  if (!level) return null;
  if (sup.warned_level && sup.warned_level <= level) return null; // already warned at this level or a closer one
  return level;
}

export function untilText(left) {
  if (left === null) return 'Not enough to tell yet';
  if (left === 0) return 'Runs out today';
  return `About ${left} ${left === 1 ? 'day' : 'days'} left`;
}

export function runsOutOn(left, today) {
  return left === null ? null : DateTime.fromISO(today).plus({ days: left }).toFormat('LLL d');
}

/** Every supply with days left, using today's portions for food. */
export async function supplyList(s, now) {
  const { q } = await import('./db.js');
  const { portionPlan } = await import('./food.js');
  const { mealsPerDay } = await import('./food.js');
  const plan = await portionPlan(s, now, await mealsPerDay(s, now));
  const perFood = new Map((plan.ready ? plan.foods : []).map((f) => [f.id, f.gPerDay]));
  const today = now.toISODate();
  return (await q('SELECT * FROM supplies ORDER BY kind, id')).map((x) => {
    const left = daysLeft(x, today, x.food_id ? perFood.get(x.food_id) : null);
    return { ...x, left, text: untilText(left), on: runsOutOn(left, today) };
  });
}

/** Sends the "running low" alerts; called with the every-minute check. */
export async function supplyAlerts(s, now, send) {
  const { run } = await import('./db.js');
  let n = 0;
  for (const x of await supplyList(s, now)) {
    const level = warnLevel(x, x.left);
    if (!level) continue;
    if (await send(x)) {
      await run('UPDATE supplies SET warned_level = ?, warned_on = ? WHERE id = ?', [level, now.toISODate(), x.id]);
      n++;
    }
  }
  return n;
}
