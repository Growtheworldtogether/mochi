'use server';
import { requireUser } from '@/lib/session';
import { one, run } from '@/lib/db';
import { utc } from '@/lib/time';
import { ok, fail } from '@/lib/flash';

function read(form) {
  const title = String(form.get('title') || '').trim().slice(0, 100);
  if (!title) fail('/dates', 'Give it a name.');
  const due = String(form.get('due_on') || '') || null;
  if (due && !/^\d{4}-\d{2}-\d{2}$/.test(due)) fail('/dates', 'Pick a date.');
  return { title, due, detail: String(form.get('detail') || '').trim().slice(0, 200) || null };
}

export async function addDate(form) {
  const { now } = await requireUser();
  const v = read(form);
  await run('INSERT INTO milestones (title, detail, due_on, estimate, created_at) VALUES (?, ?, ?, 0, ?)', [v.title, v.detail, v.due, utc(now)]);
  ok('/dates', 'Date added.');
}

/** A date typed in by you is no longer an estimate. */
export async function saveDate(form) {
  await requireUser();
  const v = read(form);
  await run('UPDATE milestones SET title = ?, detail = ?, due_on = ?, estimate = 0 WHERE id = ?', [v.title, v.detail, v.due, Number(form.get('id'))]);
  ok('/dates', 'Saved.');
}

export async function toggleDone(form) {
  const { now } = await requireUser();
  const m = await one('SELECT * FROM milestones WHERE id = ?', [Number(form.get('id'))]);
  if (!m) fail('/dates', 'That date no longer exists.');
  await run('UPDATE milestones SET done_on = ? WHERE id = ?', [m.done_on ? null : now.toISODate(), m.id]);
  ok('/dates', m.done_on ? 'Moved back to coming up.' : 'Marked as done.');
}

export async function deleteDate(form) {
  await requireUser();
  await run('DELETE FROM milestones WHERE id = ?', [Number(form.get('id'))]);
  ok('/dates', 'Deleted.');
}
