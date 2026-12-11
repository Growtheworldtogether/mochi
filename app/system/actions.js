'use server';
import { requireUser, checkPassword } from '@/lib/session';
import { one } from '@/lib/db';
import { deployNow } from '@/lib/updates';
import { ok, fail } from '@/lib/flash';

export async function updateNow(form) {
  const { me } = await requireUser();
  if (!me.owner) fail('/system', 'Only the owner can install updates.');
  const p = await one('SELECT password_hash FROM people WHERE id = ?', [me.id]);
  if (!checkPassword(String(form.get('password') || ''), p.password_hash)) fail('/system', 'That password is not right, so nothing was changed.');
  try {
    await deployNow();
  } catch (e) {
    fail('/system', e.message);
  }
  ok('/system', 'Update started. Vercel builds it in about a minute; your data stays as it is. Reload this page after that.');
}
