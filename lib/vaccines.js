// When a vaccine dose is logged with the vet's gap (3 or 4 weeks), the estimated vaccine dates become real ones.
import { DateTime } from 'luxon';
import { q, run } from './db.js';
import { birth } from './kitten.js';
import { utc, nowIn } from './time.js';

/**
 * Follow-up dates: every `gapWeeks` after `givenOn`, until a dose lands at 16 weeks of age or later
 * (the usual end of the kitten series). Without a birth date: two more doses.
 */
export function followUps(givenOn, gapWeeks, born) {
  const out = [];
  let d = DateTime.fromISO(givenOn, born ? { zone: born.zoneName } : {});
  const end = born ? born.plus({ weeks: 16 }) : null;
  for (let i = 0; i < 4; i++) {
    if (end ? d >= end : i >= 2) break;
    d = d.plus({ weeks: gapWeeks });
    out.push(d.toISODate());
  }
  return out;
}

/** Replace the open vaccine dates with the real follow-ups. Returns the new dates. */
export async function planVaccines(s, givenOn, gapWeeks) {
  const doses = Number((await q("SELECT COUNT(*) AS n FROM records WHERE kind = 'vaccine'"))[0].n);
  const dates = followUps(givenOn, gapWeeks, birth(s, s.timezone));
  const open = await q("SELECT id FROM milestones WHERE done_on IS NULL AND title LIKE 'Vaccine%' ORDER BY due_on");
  const from = DateTime.fromISO(givenOn).toFormat('LLL d');
  const detail = `Every ${gapWeeks} weeks from the dose on ${from}, as your vet said.`;
  for (let i = 0; i < dates.length; i++) {
    const title = `Vaccine, dose ${doses + 1 + i}`;
    if (open[i]) await run('UPDATE milestones SET title = ?, detail = ?, due_on = ?, estimate = 0 WHERE id = ?', [title, detail, dates[i], open[i].id]);
    else await run('INSERT INTO milestones (title, detail, due_on, estimate, created_at) VALUES (?, ?, ?, 0, ?)', [title, detail, dates[i], utc(nowIn(s.timezone))]);
  }
  for (const m of open.slice(dates.length)) await run('DELETE FROM milestones WHERE id = ?', [m.id]);
  return dates;
}
