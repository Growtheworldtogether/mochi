'use server';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { getSettings } from '@/lib/settings';
import { checkPassword, startSession, endSession } from '@/lib/session';
import { one } from '@/lib/db';

// A slow-down for wrong passwords, kept in memory for this server instance.
const misses = new Map();
const back = (msg) => redirect('/login?error=' + encodeURIComponent(msg));

export async function signIn(form) {
  const s = await getSettings();
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0] || 'local';
  const m = misses.get(ip) || { n: 0, until: 0 };
  if (m.until > Date.now()) back('Too many tries. Wait 5 minutes, then try again.');
  const person = await one('SELECT * FROM people WHERE id = ?', [Number(form.get('person'))]);
  if (!person || !checkPassword(String(form.get('password') || ''), person.password_hash)) {
    m.n += 1;
    if (m.n >= 5) { m.until = Date.now() + 5 * 60 * 1000; m.n = 0; }
    misses.set(ip, m);
    back('That password is not right.');
  }
  misses.delete(ip);
  await startSession(s.session_secret, person.id);
  redirect('/');
}

export async function signOut() {
  await endSession();
  redirect('/login');
}
