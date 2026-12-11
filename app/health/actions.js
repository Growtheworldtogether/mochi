'use server';
import { requireUser } from '@/lib/session';
import { one, run } from '@/lib/db';
import { STOOLS } from '@/lib/health';
import { ok, fail } from '@/lib/flash';

/** One entry per day: saving again the same day fills in or changes that day's entry. */
export async function saveHealth(form) {
  const { now } = await requireUser();
  const day = String(form.get('logged_on') || now.toISODate());
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day > now.toISODate()) fail('/health', 'Pick today or an earlier day.');
  const wText = String(form.get('weight_g') || '').trim();
  const weight = wText ? Number(wText) : null;
  if (weight !== null && !(Number.isInteger(weight) && weight >= 50 && weight <= 15000)) fail('/health', 'Enter her weight in grams, for example 950.');
  const stool = String(form.get('stool') || '') || null;
  if (stool && !STOOLS[stool]) fail('/health', 'Pick one of the stool options.');
  const note = String(form.get('note') || '').trim().slice(0, 255) || null;
  if (weight === null && !stool && !note) fail('/health', 'Enter a weight, a stool check or a note.');

  const old = await one('SELECT * FROM health_logs WHERE logged_on = ?', [day]);
  if (old) {
    await run('UPDATE health_logs SET weight_g = ?, stool = ?, note = ? WHERE id = ?', [weight ?? old.weight_g, stool ?? old.stool, note ?? old.note, old.id]);
  } else {
    await run('INSERT INTO health_logs (logged_on, weight_g, stool, note) VALUES (?, ?, ?, ?)', [day, weight, stool, note]);
  }
  ok('/health', 'Saved.');
}

export async function deleteHealth(form) {
  await requireUser();
  await run('DELETE FROM health_logs WHERE id = ?', [Number(form.get('id'))]);
  ok('/health', 'Entry deleted.');
}
