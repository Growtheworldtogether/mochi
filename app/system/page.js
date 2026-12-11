import Link from 'next/link';
import { DateTime } from 'luxon';
import Shell from '@/components/Shell';
import { requireUser } from '@/lib/session';
import { isNight } from '@/lib/night';
import { current, latest } from '@/lib/updates';
import { updateNow } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Updates' };

export default async function System({ searchParams }) {
  const sp = await searchParams;
  const { s, now, me } = await requireUser();
  const cur = current();
  let newest = null;
  let problem = null;
  if (sp.check) {
    try { newest = await latest(); } catch (e) { problem = e.message; }
  }
  const hook = !!process.env.DEPLOY_HOOK_URL;

  return (
    <Shell active="settings" ok={sp.ok} error={sp.error || problem} night={isNight(now)}>
      <header>
        <div className="kicker"><Link href="/settings">Settings</Link></div>
        <h1 style={{ fontSize: 30, fontWeight: 800 }}>Updates</h1>
      </header>

      <section className="card">
        <h2>Running now</h2>
        <p className="small" style={{ margin: 0 }}>{cur.short ? <>Version <strong>{cur.short}</strong>{cur.message ? `: ${cur.message}` : ''}</> : 'A copy running on this computer, not on Vercel.'}</p>
        <p className="small muted" style={{ margin: 0 }}>Her data lives in the database, separate from the app, so updates never touch it. New tables or columns are added by themselves the first time the new version runs.</p>
        <Link className="btn btn-block" href="/system?check=1">Check for updates</Link>
      </section>

      {newest ? (
        <section className="card">
          <h2>{newest.newer ? 'A newer version is ready' : 'You have the newest version'}</h2>
          <p className="small" style={{ margin: 0 }}>Newest on GitHub: <strong>{newest.short}</strong>: {newest.message} ({DateTime.fromISO(newest.date).setZone(s.timezone).toFormat('LLL d, h:mm a')})</p>
          {newest.changes.length ? <ul className="dangers">{newest.changes.map((c) => <li key={c}>{c}</li>)}</ul> : null}
          {newest.newer ? (
            me.owner ? (
              <form action={updateNow} className="form">
                <label className="field">Your password<input type="password" name="password" required autoComplete="current-password" /></label>
                <button className="btn btn-primary btn-block" type="submit" disabled={!hook}>Update now</button>
                {!hook ? <small className="muted">Needs a deploy hook first: see below.</small> : null}
              </form>
            ) : <p className="small muted" style={{ margin: 0 }}>Ask the owner to install it.</p>
          ) : null}
        </section>
      ) : null}

      <section className="card">
        <h2>How updates work</h2>
        <ol className="steps">
          <li>Usually you do nothing: every change pushed to GitHub is published by Vercel within a minute or two.</li>
          <li>If an update ever did not go out on its own, <strong>Update now</strong> asks Vercel to publish the newest version.</li>
          <li>For that button, add a deploy hook once: in Vercel open the project, <strong>Settings › Git › Deploy Hooks</strong>, create one for the <strong>main</strong> branch, then add its address as the environment variable <strong>DEPLOY_HOOK_URL</strong> and redeploy.{hook ? ' (Done: the hook is set.)' : ''}</li>
          <li>To go back to an earlier version, open the project in Vercel, <strong>Deployments</strong>, pick a previous one and choose <strong>Promote</strong> (instant rollback).</li>
        </ol>
      </section>
    </Shell>
  );
}
