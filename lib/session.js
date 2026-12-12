// Sign-in for the one owner: a password set during setup, and a signed cookie that lasts a year.
import 'server-only';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import crypto from 'node:crypto';
import { getSettings, putSettings } from './settings.js';
import { nowIn, utc } from './time.js';
import { q, one, run } from './db.js';

const COOKIE = 'mochi_session';
const YEAR = 60 * 60 * 24 * 365;

export function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  return `scrypt$${salt}$${crypto.scryptSync(pw, salt, 32).toString('hex')}`;
}

export function checkPassword(pw, stored) {
  const [, salt, hash] = String(stored || '').split('$');
  if (!salt || !hash) return false;
  const a = Buffer.from(hash, 'hex');
  const b = crypto.scryptSync(String(pw), salt, 32);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function sign(value, secret) {
  return crypto.createHmac('sha256', secret).update(value).digest('base64url');
}

export async function startSession(secret, personId) {
  const exp = Math.floor(Date.now() / 1000) + YEAR;
  const value = `p${personId}.${exp}`;
  (await cookies()).set(COOKIE, `${value}.${sign(value, secret)}`, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: YEAR });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

/** The person id in a valid cookie, or null. */
function personFrom(raw, secret) {
  if (!raw || !secret) return null;
  const i = raw.lastIndexOf('.');
  const value = raw.slice(0, i);
  const sig = raw.slice(i + 1);
  const good = sign(value, secret);
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null;
  const [who, exp] = value.split('.');
  if (!(Number(exp) > Date.now() / 1000) || !/^p\d+$/.test(who)) return null;
  return Number(who.slice(1));
}

/** True once setup has made the first person. Older installs with only a password get it as "Me". */
export async function isSetUp(s) {
  if ((await one('SELECT COUNT(*) AS n FROM people')).n > 0) return true;
  if (s.password_hash) {
    await run('INSERT INTO people (name, password_hash, owner, created_at) VALUES (?, ?, 1, ?)', ['Me', s.password_hash, utc(nowIn(s.timezone))]);
    return true;
  }
  return false;
}

async function me(s) {
  const id = personFrom((await cookies()).get(COOKIE)?.value, s.session_secret);
  return id ? await one('SELECT id, name, owner FROM people WHERE id = ?', [id]) : null;
}

/** For pages and actions: settings, "now" and who is signed in; or off to setup / sign-in. */
export async function requireUser() {
  const s = await getSettings();
  const [setUp, person] = await Promise.all([isSetUp(s), me(s)]);
  if (!setUp) redirect('/setup');
  if (!person) redirect('/login');
  return { s, tz: s.timezone, now: nowIn(s.timezone), me: person };
}

/** For the page's own fetch calls: the person, or null. No redirect. */
export async function signedIn(s) {
  return me(s);
}

/** The address people open the app at, for links inside phone alerts. */
export async function baseUrl() {
  const h = await headers();
  const host = h.get('x-forwarded-host') || h.get('host');
  const proto = h.get('x-forwarded-proto') || (host?.startsWith('localhost') || host?.startsWith('127.') ? 'http' : 'https');
  return `${proto}://${host}`;
}
