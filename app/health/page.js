import Link from 'next/link';
import { DateTime } from 'luxon';
import { isNight } from '@/lib/night';
import Shell from '@/components/Shell';
import Confirm from '@/components/Confirm';
import { requireUser } from '@/lib/session';
import { q } from '@/lib/db';
import { warnings, STOOLS } from '@/lib/health';
import { saveHealth, deleteHealth } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Health' };
const d = (iso) => DateTime.fromISO(iso).toFormat('LLL d');
const g = (n) => Number(n).toLocaleString('en-US');

export default async function Health({ searchParams }) {
  const sp = await searchParams;
  const { now } = await requireUser();
  const weights = (await q('SELECT * FROM health_logs WHERE weight_g IS NOT NULL ORDER BY logged_on DESC LIMIT 8')).reverse();
  const latest = weights.at(-1);
  const before = weights.length > 1 ? weights.at(-2) : null;
  const change = latest && before ? latest.weight_g - before.weight_g : null;
  const max = Math.max(1, ...weights.map((w) => w.weight_g));
  const notes = await q('SELECT * FROM health_logs ORDER BY logged_on DESC LIMIT 10');
  const warn = await warnings(now);
  const today = now.toISODate();

  return (
    <Shell active="health" ok={sp.ok} error={sp.error} night={isNight(now)}>
      <header>
        <div className="kicker">Growth and health</div>
        <h1 style={{ fontSize: 30, fontWeight: 800, letterSpacing: '-.5px' }}>Health log</h1>
      </header>

      <Link href="/food" className="card linkcard"><span className="ticon" style={{ width: 38, height: 38, background: '#FFE7D1' }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#C2560C" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M3 12h18a9 9 0 0 1-18 0z" /></svg></span><span><strong>Food &amp; supplies</strong><small>Portions for her weight, and when food or litter runs out</small></span></Link>

      {warn.map((w) => <div key={w.text} className={`note note-${w.level}`} role={w.level === 'warn' ? 'alert' : undefined}>{w.text}</div>)}

      {latest ? (
        <section className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
            <div>
              <div className="small muted" style={{ fontWeight: 600 }}>Weight, {d(latest.logged_on)}</div>
              <div className="big">{g(latest.weight_g)} g</div>
            </div>
            {change !== null ? <span className={`pill${change <= 0 ? ' pill-hot' : ''}`}>{change > 0 ? '+' : ''}{g(change)} g since {d(before.logged_on)}</span> : null}
          </div>
          {weights.length > 1 ? (
            <div className="bars" style={{ '--n': weights.length }} role="img" aria-label={`Weights: ${weights.map((w) => `${d(w.logged_on)} ${w.weight_g} grams`).join(', ')}`}>
              {weights.map((w) => <div key={w.id}><i style={{ height: Math.max(8, Math.round((w.weight_g / max) * 64)) }} /><span>{d(w.logged_on)}</span></div>)}
            </div>
          ) : null}
        </section>
      ) : null}

      <form action={saveHealth} className="card form">
        <h2>Log today</h2>
        <div className="two">
          <label className="field">Weight in grams<input type="number" name="weight_g" inputMode="numeric" min="50" max="15000" placeholder="e.g. 950" /></label>
          <label className="field">Day<input type="date" name="logged_on" defaultValue={today} max={today} required /></label>
        </div>
        <fieldset style={{ border: 0, margin: 0, padding: 0 }}>
          <legend className="field" style={{ padding: 0, marginBottom: 6 }}>Stool</legend>
          <div className="seg">
            {Object.entries(STOOLS).map(([k, label]) => <label key={k}><input type="radio" name="stool" value={k} /><span>{label}</span></label>)}
          </div>
        </fieldset>
        <label className="field">Note<input type="text" name="note" maxLength={255} placeholder="Ate well, sneezed twice…" /></label>
        <button className="btn btn-primary btn-block" type="submit">Save</button>
      </form>

      {notes.length ? (
        <section className="card">
          <h2 className="label" style={{ margin: 0 }}>Recent entries</h2>
          <div>
            {notes.map((n) => (
              <div className="log" key={n.id}>
                <div>
                  <strong>{d(n.logged_on)}</strong>{n.weight_g ? ` · ${g(n.weight_g)} g` : ''}{n.stool ? ` · ${STOOLS[n.stool]} stool` : ''}
                  {n.note ? <><br />{n.note}</> : null}
                </div>
                <Confirm action={deleteHealth} message="Delete this entry?" fields={{ id: n.id }} className="link-btn">Delete</Confirm>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </Shell>
  );
}
