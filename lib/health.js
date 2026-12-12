import { q } from './db.js';
import { DateTime } from 'luxon';
import { daysBetween } from './time.js';

export const STOOLS = { normal: 'Normal', soft: 'Soft', runny: 'Runny', none: 'None' };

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
