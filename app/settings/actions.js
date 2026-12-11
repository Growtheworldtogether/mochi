'use server';
import crypto from 'node:crypto';
import { DateTime } from 'luxon';
import { requireUser } from '@/lib/session';
import { putSettings } from '@/lib/settings';
import { publish } from '@/lib/reminders';
import { baseUrl, hashPassword, checkPassword } from '@/lib/session';
import { one, run, q } from '@/lib/db';
import { utc } from '@/lib/time';
import { ok, fail } from '@/lib/flash';

export async function saveProfile(form) {
  const { now } = await requireUser();
  const name = String(form.get('kitten_name') || '').trim().slice(0, 40);
  if (!name) fail('/settings', 'Give her a name.');
  const tz = String(form.get('timezone') || '');
  if (!Intl.supportedValuesOf('timeZone').includes(tz) && tz !== 'UTC') fail('/settings', 'Pick your time zone from the list.');
  const birth = String(form.get('kitten_birth') || '') || null;
  if (birth && (!DateTime.fromISO(birth).isValid || birth > now.toISODate())) fail('/settings', 'Enter her birth date, not a future date.');
  const home = String(form.get('came_home') || '') || null;
  if (home && (!DateTime.fromISO(home).isValid || home > now.toISODate())) fail('/settings', 'Enter the day she came home, not a future date.');
  const server = String(form.get('ntfy_server') || '').trim();
  if (!/^https?:\/\/\S+$/.test(server)) fail('/settings', 'Enter the alert server as a web address.');
  const topic = String(form.get('ntfy_topic') || '').trim();
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(topic)) fail('/settings', 'The topic needs 6 to 64 letters, numbers, dashes or underscores.');
  await putSettings({
    kitten_name: name, kitten_birth: birth, kitten_breed: String(form.get('kitten_breed') || '').trim().slice(0, 60) || null, came_home: home, timezone: tz,
    ntfy_server: server, ntfy_topic: topic, ntfy_token: String(form.get('ntfy_token') || '').trim() || null,
  });
  ok('/settings', 'Settings saved.');
}

export async function testAlert() {
  const { s } = await requireUser();
  const sent = await publish({ title: `${s.kitten_name}: test alert`, message: 'If you can read this, reminders reach your phone.', priority: 4, tags: ['cat'], click: `${await baseUrl()}/` }, s);
  if (!sent) fail('/settings', 'The alert could not be sent. Check the server address and topic, then try again.');
  ok('/settings', 'Test alert sent. It should be on your phone in a few seconds.');
}

export async function newKey() {
  await requireUser();
  await putSettings({ api_token: crypto.randomBytes(24).toString('base64url') });
  ok('/settings', 'New key made. Update cron-job.org, the widget script and the Shortcut with it: the old key no longer works.');
}

export async function addPerson(form) {
  const { now } = await requireUser();
  const name = String(form.get('name') || '').trim().slice(0, 30);
  if (!name) fail('/settings', 'Give them a name.');
  const pw = String(form.get('password') || '');
  if (pw.length < 10) fail('/settings', 'Give them a password of at least 10 characters.');
  if (await one('SELECT id FROM people WHERE lower(name) = lower(?)', [name])) fail('/settings', 'Someone already has that name.');
  await run('INSERT INTO people (name, password_hash, owner, created_at) VALUES (?, ?, 0, ?)', [name, hashPassword(pw), utc(now)]);
  ok('/settings', `${name} can now sign in. Share the ntfy topic with them too, so they get the alerts.`);
}

export async function removePerson(form) {
  const { me } = await requireUser();
  const p = await one('SELECT * FROM people WHERE id = ?', [Number(form.get('id'))]);
  if (!p || p.owner || p.id === me.id) fail('/settings', 'You cannot remove yourself or the owner.');
  await run('DELETE FROM people WHERE id = ?', [p.id]);
  ok('/settings', `${p.name} can no longer sign in.`);
}

export async function changePassword(form) {
  const { me } = await requireUser();
  const p = await one('SELECT * FROM people WHERE id = ?', [me.id]);
  if (!checkPassword(String(form.get('current') || ''), p.password_hash)) fail('/settings', 'Your current password is not right.');
  const pw = String(form.get('password') || '');
  if (pw.length < 10) fail('/settings', 'Use a new password of at least 10 characters.');
  await run('UPDATE people SET password_hash = ? WHERE id = ?', [hashPassword(pw), me.id]);
  ok('/settings', 'Password changed.');
}
