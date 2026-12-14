import { q, one, run } from './db.js';
import { DateTime } from 'luxon';
import { daysBetween } from './time.js';

export const STOOLS = { normal: 'Normal', soft: 'Soft', runny: 'Runny', none: 'None' };

/** A weight in grams the app accepts. Catches 0.95 typed for 950 g. */
export const goodWeight = (g) => Number.isInteger(g) && g >= 50 && g <= 15000;

/** One entry per day: saving again fills in or changes that day's entry. */
export async function saveLog(day, { weight = null, stool = null, note = null }) {
  const old = await one('SELECT * FROM health_logs WHERE logged_on = ?', [day]);
  if (old) await run('UPDATE health_logs SET weight_g = ?, stool = ?, note = ? WHERE id = ?', [weight ?? old.weight_g, stool ?? old.stool, note ?? old.note, old.id]);
  else await run('INSERT INTO health_logs (logged_on, weight_g, stool, note) VALUES (?, ?, ?, ?)', [day, weight, stool, note]);
}

/** Grams a week between the latest weight and one about a week or more before it, or the one before if that's all there is. */
export function weeklyGain(weights) {
  if (weights.length < 2) return null;
  const last = weights.at(-1);
  const ref = [...weights].reverse().find((w) => daysBetween(w.logged_on, last.logged_on) >= 6) ?? weights.at(-2);
  const days = Math.max(1, daysBetween(ref.logged_on, last.logged_on));
  return { perWeek: Math.round(((last.weight_g - ref.weight_g) / days) * 7), since: ref.logged_on, days };
}

/** Things worth acting on. */
export async function warnings(now) {
  const out = [];
  const today = now.toISODate();
  const [w, st] = await Promise.all([
    q('SELECT * FROM health_logs WHERE weight_g IS NOT NULL ORDER BY logged_on DESC LIMIT 2'),
    q('SELECT * FROM health_logs WHERE stool IS NOT NULL ORDER BY logged_on DESC LIMIT 2'),
  ]);
  if (!w.length) out.push({ level: 'info', text: 'Weigh her to start her growth record. A kitchen scale works: weigh a bowl, then her sitting in it.' });
  else if (daysBetween(w[0].logged_on, today) >= 8) out.push({ level: 'info', text: 'It has been more than a week since you weighed her.' });
  if (w.length === 2 && w[0].weight_g <= w[1].weight_g && daysBetween(w[1].logged_on, w[0].logged_on) >= 5) {
    out.push({ level: 'warn', text: `No weight gain since ${DateTime.fromISO(w[1].logged_on).toFormat('LLL d')}. Kittens should gain every week, so mention it to your vet.` });
  }
  if (st.length === 2 && st.every((l) => l.stool === 'soft' || l.stool === 'runny')
    && daysBetween(st[1].logged_on, st[0].logged_on) === 1 && daysBetween(st[0].logged_on, today) <= 1) {
    out.push({ level: 'warn', text: 'Soft or runny stools two days running. Call your vet: kittens can dehydrate quickly.' });
  }
  return out;
}
