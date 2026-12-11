'use server';
import { requireUser } from '@/lib/session';
import { one, run } from '@/lib/db';
import { utc, daysBetween } from '@/lib/time';
import { ok, fail } from '@/lib/flash';

const n = (v) => { const x = Number(String(v ?? '').trim()); return String(v ?? '').trim() === '' || !Number.isFinite(x) ? null : x; };

export async function saveFood(form) {
  const { now } = await requireUser();
  const name = String(form.get('name') || '').trim().slice(0, 60);
  if (!name) fail('/food', 'Give the food a name.');
  const kcal = n(form.get('kcal_per_100g'));
  if (!kcal || kcal < 10 || kcal > 700) fail('/food', 'Enter calories per 100 g. On the label, kcal/kg ÷ 10.');
  const share = Math.max(1, Math.min(100, Math.round(n(form.get('share')) || 100)));
  const vals = [name, form.get('kind') === 'dry' ? 'dry' : 'wet', kcal, share, n(form.get('unit_g')), n(form.get('chart_g_per_day')), n(form.get('label_photo')), n(form.get('chart_photo'))];
  const id = n(form.get('id'));
  if (id) await run('UPDATE foods SET name=?, kind=?, kcal_per_100g=?, share=?, unit_g=?, chart_g_per_day=?, label_photo=?, chart_photo=? WHERE id=?', [...vals, id]);
  else await run('INSERT INTO foods (name, kind, kcal_per_100g, share, unit_g, chart_g_per_day, label_photo, chart_photo, created_at) VALUES (?,?,?,?,?,?,?,?,?)', [...vals, utc(now)]);
  ok('/food', 'Food saved.');
}

export async function deleteFood(form) {
  await requireUser();
  await run('UPDATE foods SET active = 0 WHERE id = ?', [Number(form.get('id'))]);
  ok('/food', 'Food removed.');
}

export async function saveSupply(form) {
  const { now } = await requireUser();
  const name = String(form.get('name') || '').trim().slice(0, 60);
  if (!name) fail('/food', 'Give the supply a name.');
  const kind = ['food', 'litter', 'other'].includes(form.get('kind')) ? String(form.get('kind')) : 'other';
  const unit = String(form.get('unit') || 'g');
  const amount = n(form.get('amount'));
  let size = null, items = null, itemG = null;
  if (kind === 'food') {
    if (unit === 'items') { items = Math.round(amount || 0); itemG = n(form.get('item_g')); if (!items || !itemG) fail('/food', 'Enter how many pouches or cans, and the grams in each.'); }
    else { size = unit === 'kg' ? (amount || 0) * 1000 : amount; if (!size) fail('/food', 'Enter the size of the bag or box.'); }
  }
  const guess = kind !== 'food' ? Math.round(n(form.get('guess_days')) || 0) || null : null;
  if (kind !== 'food' && !guess) fail('/food', 'Guess how many days one lasts. The app learns the real number after the first one.');
  await run('INSERT INTO supplies (name, kind, food_id, size_g, item_g, items, guess_days, opened_on, created_at) VALUES (?,?,?,?,?,?,?,?,?)',
    [name, kind, n(form.get('food_id')), size, itemG, items, guess, now.toISODate(), utc(now)]);
  ok('/food', 'Supply added. It counts from today.');
}

/** "Opened a new one": remembers how long the last one lasted, then starts counting again. */
export async function openedNew(form) {
  const { now } = await requireUser();
  const x = await one('SELECT * FROM supplies WHERE id = ?', [Number(form.get('id'))]);
  if (!x) fail('/food', 'That supply no longer exists.');
  const lasted = x.opened_on ? Math.max(1, daysBetween(x.opened_on, now.toISODate())) : null;
  await run('UPDATE supplies SET opened_on = ?, last_lasted_days = COALESCE(?, last_lasted_days), warned_level = NULL, warned_on = NULL WHERE id = ?', [now.toISODate(), x.kind === 'food' ? null : lasted, x.id]);
  ok('/food', lasted && x.kind !== 'food' ? `Noted. The last one lasted ${lasted} days.` : 'Noted. Counting from today.');
}

export async function deleteSupply(form) {
  await requireUser();
  await run('DELETE FROM supplies WHERE id = ?', [Number(form.get('id'))]);
  ok('/food', 'Supply removed.');
}
