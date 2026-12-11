import { redirect } from 'next/navigation';
import Kitten from '@/components/Kitten';
import { getSettings } from '@/lib/settings';
import { isSetUp } from '@/lib/session';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Set up' };

export default async function Setup({ searchParams }) {
  const { error } = await searchParams;
  let s;
  try {
    s = await getSettings();
  } catch (e) {
    return <NoDatabase message={e.message} />;
  }
  if (await isSetUp(s)) redirect('/');
  const needCode = !!process.env.VERCEL || !!process.env.APP_SETUP_CODE;
  const missingCode = !!process.env.VERCEL && !process.env.APP_SETUP_CODE;
  const zones = Intl.supportedValuesOf('timeZone');
  const { setUp } = await import('./actions');

  return (
    <main className="app page" style={{ paddingBottom: 40 }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, marginTop: 12 }}>
        <Kitten mood="happy" />
        <h1 style={{ fontSize: 28, fontWeight: 800 }}>Set up your kitten app</h1>
        <p className="muted" style={{ margin: 0, textAlign: 'center' }}>One time only. Her age sets the starting plan, and you can change all of it later.</p>
      </div>
      {error ? <div className="flash flash-bad" role="alert">{error}</div> : null}
      {missingCode ? (
        <div className="note note-warn">In Vercel, open this project, Settings, Environment Variables, and add <strong>APP_SETUP_CODE</strong> with any secret word. Redeploy, then come back. It stops strangers from setting up your app before you do.</div>
      ) : null}
      <form action={setUp} className="card form">
        {needCode ? <label className="field">Setup code<input name="code" required autoComplete="off" /><small>The APP_SETUP_CODE you added in Vercel.</small></label> : null}
        <div className="two">
          <label className="field">Kitten&apos;s name<input name="name" defaultValue="Mochi" required maxLength={40} /></label>
          <label className="field">Birth date<input type="date" name="birth" /></label>
        </div>
        <div className="two">
          <label className="field">Breed (optional)<input name="breed" defaultValue="Turkish Angora" maxLength={60} /></label>
          <label className="field">Day she came home<input type="date" name="came_home" /></label>
        </div>
        <label className="field">Your time zone<select name="timezone" defaultValue="Africa/Lagos">{zones.map((z) => <option key={z} value={z}>{z.replaceAll('_', ' ')}</option>)}</select></label>
        <label className="field">Your name<input name="you" required maxLength={30} placeholder="Shown when you tick a task" /></label>
        <label className="field">Password<input type="password" name="password" required minLength={10} autoComplete="new-password" /><small>At least 10 characters. You stay signed in on your phone.</small></label>
        <label className="field">Repeat password<input type="password" name="password2" required autoComplete="new-password" /></label>
        <button className="btn btn-primary btn-block" type="submit">Set up</button>
      </form>
    </main>
  );
}

function NoDatabase({ message }) {
  return (
    <main className="app page">
      <h1 style={{ fontSize: 28, fontWeight: 800 }}>Connect a database</h1>
      <div className="note note-warn">{message}</div>
      <ol className="steps">
        <li>Sign in at turso.tech (free) and create a database.</li>
        <li>Copy its URL (starts with libsql://) and create a token for it.</li>
        <li>In Vercel, open this project, Settings, Environment Variables, and add <strong>TURSO_DATABASE_URL</strong> and <strong>TURSO_AUTH_TOKEN</strong>.</li>
        <li>Redeploy, then open this page again.</li>
      </ol>
    </main>
  );
}
