// The phone's widget, alert buttons, alarm Shortcut and cron-job.org send the app's secret key instead of signing in.
import crypto from 'node:crypto';
import { getSettings } from './settings.js';
import { nowIn } from './time.js';

export async function fromPhone(request) {
  const s = await getSettings();
  const url = new URL(request.url);
  const given = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '') || url.searchParams.get('token') || '';
  const token = s.api_token || '';
  const ok = token && given && given.length === token.length && crypto.timingSafeEqual(Buffer.from(given), Buffer.from(token));
  if (!ok) return { error: Response.json({ ok: false, message: 'Wrong or missing key.' }, { status: 401 }) };
  return { s, now: nowIn(s.timezone), origin: `${request.headers.get('x-forwarded-proto') || url.protocol.replace(':', '')}://${request.headers.get('x-forwarded-host') || url.host}` };
}
