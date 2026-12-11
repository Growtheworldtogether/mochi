import { getSettings } from '@/lib/settings';
import { signedIn } from '@/lib/session';
import { one } from '@/lib/db';

/** A stored photo, for signed-in people only. */
export async function GET(request, { params }) {
  const s = await getSettings();
  if (!(await signedIn(s))) return new Response('Sign in first.', { status: 401 });
  const p = await one('SELECT mime, data FROM photos WHERE id = ?', [Number((await params).id)]);
  if (!p) return new Response('Not found', { status: 404 });
  return new Response(Buffer.from(p.data, 'base64'), { headers: { 'Content-Type': p.mime, 'Cache-Control': 'private, max-age=31536000, immutable' } });
}
