'use server';
import { requireUser } from '@/lib/session';
import { run } from '@/lib/db';
import { STOOLS, goodWeight, saveLog } from '@/lib/health';
import { tickWeigh } from '@/lib/today';
import { ok, fail } from '@/lib/flash';

/** One entry per day: saving again the same day fills in or changes that day's entry. */
export async function saveHealth(form) {
  const { s, now, me } = await requireUser();
  const day = String(form.get('logged_on') || now.toISODate());
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day > now.toISODate()) fail('/health', 'Pick today or an earlier day.');
  const wText = String(form.get('weight_g') || '').trim();
  const weight = wText ? Number(wText) : null;
  if (weight !== null && !goodWeight(weight)) fail('/health', 'Enter her weight in grams, for example 950.');
  const stool = String(form.get('stool') || '') || null;
  if (stool && !STOOLS[stool]) fail('/health', 'Pick one of the stool options.');
  const note = String(form.get('note') || '').trim().slice(0, 255) || null;
  if (weight === null && !stool && !note) fail('/health', 'Enter a weight, a stool check or a note.');

  await saveLog(day, { weight, stool, note });
  const ticked = weight !== null && day === now.toISODate() ? await tickWeigh(s, now, me.name) : 0;
  ok('/health', ticked ? 'Saved, and Weigh her is ticked off on Today.' : 'Saved.');
}

export async function deleteHealth(form) {
  await requireUser();
  await run('DELETE FROM health_logs WHERE id = ?', [Number(form.get('id'))]);
  ok('/health', 'Entry deleted.');
}
