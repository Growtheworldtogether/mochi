import { redirect } from 'next/navigation';
import Kitten from '@/components/Kitten';
import { getSettings } from '@/lib/settings';
import { signIn } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Sign in' };

export default async function Login({ searchParams }) {
  const { error } = await searchParams;
  const s = await getSettings();
  if (!s.password_hash) redirect('/setup');
  return (
    <main className="app page" style={{ paddingBottom: 40, maxWidth: 420 }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, marginTop: 24 }}>
        <Kitten mood="happy" />
        <h1 style={{ fontSize: 28, fontWeight: 800 }}>{s.kitten_name}</h1>
        <p className="muted" style={{ margin: 0 }}>Sign in once. You stay signed in on this phone.</p>
      </div>
      <form action={signIn} className="card form">
        <label className="field">Password<input type="password" name="password" required autoComplete="current-password" autoFocus /></label>
        {error ? <div className="err" role="alert">{error}</div> : null}
        <button className="btn btn-primary btn-block" type="submit">Sign in</button>
      </form>
    </main>
  );
}
