import { redirect } from 'next/navigation';
import Kitten from '@/components/Kitten';
import { getSettings } from '@/lib/settings';
import { signIn } from './actions';
import { isSetUp } from '@/lib/session';
import { q } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Sign in' };

export default async function Login({ searchParams }) {
  const { error } = await searchParams;
  const s = await getSettings();
  if (!(await isSetUp(s))) redirect('/setup');
  const people = await q('SELECT id, name FROM people ORDER BY owner DESC, id');
  return (
    <main className="app page" style={{ paddingBottom: 40, maxWidth: 420 }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, marginTop: 24 }}>
        <Kitten mood="happy" />
        <h1 style={{ fontSize: 28, fontWeight: 800 }}>{s.kitten_name}</h1>
        <p className="muted" style={{ margin: 0 }}>Sign in once. You stay signed in on this phone.</p>
      </div>
      <form action={signIn} className="card form">
        {people.length > 1 ? (
          <fieldset style={{ border: 0, margin: 0, padding: 0 }}>
            <legend className="field" style={{ padding: 0, marginBottom: 6 }}>Who are you?</legend>
            <div className="seg" style={{ '--n': people.length }}>{people.map((p, i) => <label key={p.id}><input type="radio" name="person" value={p.id} defaultChecked={i === 0} /><span>{p.name}</span></label>)}</div>
          </fieldset>
        ) : <input type="hidden" name="person" value={people[0]?.id} />}
        <label className="field">Password<input type="password" name="password" required autoComplete="current-password" autoFocus /></label>
        {error ? <div className="err" role="alert">{error}</div> : null}
        <button className="btn btn-primary btn-block" type="submit">Sign in</button>
      </form>
    </main>
  );
}
