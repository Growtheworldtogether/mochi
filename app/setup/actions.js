'use server';
import crypto from 'node:crypto';
import { redirect } from 'next/navigation';
import { DateTime } from 'luxon';
import { getSettings, putSettings } from '@/lib/settings';
import { hashPassword, startSession, isSetUp } from '@/lib/session';
import { run } from '@/lib/db';
import { utc } from '@/lib/time';
import { seed } from '@/lib/defaults';
import { nowIn } from '@/lib/time';

const back = (msg) => redirect(`/setup?error=${encodeURIComponent(msg)}`);

export async function setUp(form) {
  const s = await getSettings();
  if (await isSetUp(s)) redirect('/login');
  const code = process.env.APP_SETUP_CODE;
  if (process.env.VERCEL && !code) back('Add APP_SETUP_CODE in Vercel first (see the steps on this page).');
  if (code && String(form.get('code') || '').trim() !== code) back('That setup code does not match APP_SETUP_CODE in Vercel.');

  const name = String(form.get('name') || '').trim().slice(0, 40) || 'Mochi';
  const tz = String(form.get('timezone') || 'Africa/Lagos');
  if (!Intl.supportedValuesOf('timeZone').includes(tz) && tz !== 'UTC') back('Pick your time zone from the list.');
  const birthText = String(form.get('birth') || '');
  const birth = birthText ? DateTime.fromISO(birthText, { zone: tz }) : null;
  if (birth && (!birth.isValid || birth > nowIn(tz))) back('Enter her birth date, not a future date.');
  const homeText = String(form.get('came_home') || '');
  const home = homeText ? DateTime.fromISO(homeText, { zone: tz }) : null;
  if (home && (!home.isValid || home > nowIn(tz))) back('Enter the day she came home, not a future date.');
  const pw = String(form.get('password') || '');
  if (pw.length < 10) back('Use a password of at least 10 characters.');
  if (pw !== String(form.get('password2') || '')) back('The two passwords do not match.');

  const secret = crypto.randomBytes(32).toString('hex');
  await putSettings({
    kitten_name: name, kitten_birth: birth ? birth.toISODate() : null, kitten_breed: String(form.get('breed') || '').trim().slice(0, 60) || null, came_home: home ? home.toISODate() : null,
    timezone: tz, session_secret: secret, api_token: crypto.randomBytes(24).toString('base64url'),
    ntfy_topic: `${name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'kitten'}-${crypto.randomBytes(8).toString('hex')}`,
  });
  await seed(birth ? birth.startOf('day') : null, nowIn(tz));
  // Last, so a setup that failed part way can be run again.
  const who = String(form.get('you') || '').trim().slice(0, 30) || 'Me';
  const person = await run('INSERT INTO people (name, password_hash, owner, created_at) VALUES (?, ?, 1, ?)', [who, hashPassword(pw), utc(nowIn(tz))]);
  await startSession(secret, person.id);
  redirect('/settings?ok=' + encodeURIComponent(`All set. Next: set up phone alerts below.`));
}
