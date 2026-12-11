// Sign-in for the one owner: a password set during setup, and a signed cookie that lasts a year.
import 'server-only';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import crypto from 'node:crypto';
import { getSettings } from './settings.js';
import { nowIn } from './time.js';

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

export async function startSession(secret) {
  const exp = Math.floor(Date.now() / 1000) + YEAR;
  const value = `owner.${exp}`;
  (await cookies()).set(COOKIE, `${value}.${sign(value, secret)}`, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: YEAR });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

function valid(raw, secret) {
  if (!raw || !secret) return false;
  const i = raw.lastIndexOf('.');
  const value = raw.slice(0, i);
  const sig = raw.slice(i + 1);
  const good = sign(value, secret);
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return false;
  return Number(value.split('.')[1]) > Date.now() / 1000;
}

/** For pages and actions: the settings and "now", or off to setup / sign-in. */
export async function requireUser() {
  const s = await getSettings();
  if (!s.password_hash) redirect('/setup');
  if (!valid((await cookies()).get(COOKIE)?.value, s.session_secret)) redirect('/login');
  return { s, tz: s.timezone, now: nowIn(s.timezone) };
}

/** For the page's own fetch calls: true or false, no redirect. */
export async function signedIn(s) {
  return valid((await cookies()).get(COOKIE)?.value, s.session_secret);
}

/** The address people open the app at, for links inside phone alerts. */
export async function baseUrl() {
  const h = await headers();
  const host = h.get('x-forwarded-host') || h.get('host');
  const proto = h.get('x-forwarded-proto') || (host?.startsWith('localhost') || host?.startsWith('127.') ? 'http' : 'https');
  return `${proto}://${host}`;
}
