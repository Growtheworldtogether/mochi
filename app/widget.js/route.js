import { getSettings } from '@/lib/settings';
import { signedIn, baseUrl } from '@/lib/session';
import { widgetScript } from '@/lib/widgetScript';

export const dynamic = 'force-dynamic';

export async function GET() {
  const s = await getSettings();
  if (!(await signedIn(s))) return new Response('Sign in first.', { status: 401 });
  return new Response(widgetScript(await baseUrl(), s.api_token, s.kitten_name), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
