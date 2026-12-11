'use server';
import crypto from 'node:crypto';
import { DateTime } from 'luxon';
import { requireUser } from '@/lib/session';
import { putSettings } from '@/lib/settings';
import { publish } from '@/lib/reminders';
import { baseUrl } from '@/lib/session';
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
