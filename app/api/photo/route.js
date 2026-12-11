import { getSettings, putSettings } from '@/lib/settings';
import { signedIn } from '@/lib/session';
import { run } from '@/lib/db';
import { nowIn, utc } from '@/lib/time';

const PURPOSES = ['diary', 'avatar', 'label', 'chart', 'record'];

/** Saves a photo already shrunk on the phone. Body: { purpose, data (base64 JPEG), caption?, first?, taken_on? } */
export async function POST(request) {
  const s = await getSettings();
  if (!(await signedIn(s))) return Response.json({ ok: false }, { status: 401 });
  const b = await request.json().catch(() => null);
  if (!b || !PURPOSES.includes(b.purpose)) return Response.json({ ok: false, message: 'Unknown photo.' }, { status: 400 });
  const m = String(b.data || '').match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return Response.json({ ok: false, message: 'That is not a photo.' }, { status: 400 });
  if (m[2].length > 3_000_000) return Response.json({ ok: false, message: 'That photo is too big.' }, { status: 413 });
  const now = nowIn(s.timezone);
  const day = /^\d{4}-\d{2}-\d{2}$/.test(String(b.taken_on || '')) && b.taken_on <= now.toISODate() ? b.taken_on : now.toISODate();
  const r = await run('INSERT INTO photos (purpose, taken_on, caption, first, mime, data, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [b.purpose, day, String(b.caption || '').trim().slice(0, 200) || null, b.first ? 1 : 0, m[1], m[2], utc(now)]);
  if (b.purpose === 'avatar') await putSettings({ photo_id: r.id });
  return Response.json({ ok: true, id: r.id });
}
