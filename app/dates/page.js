import { DateTime } from 'luxon';
import { isNight } from '@/lib/night';
import Shell from '@/components/Shell';
import Confirm from '@/components/Confirm';
import { requireUser } from '@/lib/session';
import { q } from '@/lib/db';
import { allTasks } from '@/lib/tasks';
import { feedingStage } from '@/lib/kitten';
import { addDate, saveDate, toggleDone, deleteDate, tipToTask } from './actions';
import { tipsFor } from '@/lib/tips';
import { weeks } from '@/lib/kitten';
import Link from 'next/link';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Vet & dates' };

export default async function Dates({ searchParams }) {
  const sp = await searchParams;
  const { s, now } = await requireUser();
  const upcoming = await q('SELECT * FROM milestones WHERE done_on IS NULL ORDER BY due_on IS NULL, due_on');
  const done = await q('SELECT * FROM milestones WHERE done_on IS NOT NULL ORDER BY done_on DESC');
  const stage = feedingStage(s, await allTasks(), now);
  const today = now.toISODate();
  const soonLimit = now.plus({ days: 7 }).toISODate();

  return (
    <Shell active="dates" ok={sp.ok} error={sp.error} night={isNight(now)}>
      <header>
        <div className="kicker">{s.kitten_birth ? `Born ${DateTime.fromISO(s.kitten_birth).toFormat('LLL d, yyyy')}` : 'Birth date not set'}{s.kitten_breed ? ` · ${s.kitten_breed}` : ''}</div>
        <h1 style={{ fontSize: 30, fontWeight: 800, letterSpacing: '-.5px' }}>Vet &amp; dates</h1>
      </header>

      <Link href="/vet" className="card linkcard">
        <span className="ticon" style={{ width: 38, height: 38, background: '#DDF0EC' }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0F6E6A" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="15" rx="3" /><path d="M12 9v7M8.5 12.5h7" /></svg></span>
        <span><strong>Vet card</strong><small>{s.vet_phone ? `Call ${s.vet_name || 'the vet'} · records · dangers` : 'Vet phone, records with photos, and what is dangerous for cats'}</small></span>
      </Link>

      {stage.meals ? (
        <section className="card stage">
          <h2 className="label">Feeding stage</h2>
          <div style={{ fontSize: 17, fontWeight: 700 }}>{stage.meals} meals a day</div>
          <p>{stage.nextOn ? <>From <strong>{stage.nextOn.toFormat('LLL d')}</strong> the Today list switches to {stage.nextMeals} meals a day on its own. </> : null}Portions follow the food&apos;s label for her weight.</p>
        </section>
      ) : null}

      <section className="group">
        <h2 className="label">Coming up</h2>
        {upcoming.length ? upcoming.map((m) => {
          const due = m.due_on ? DateTime.fromISO(m.due_on) : null;
          const soon = m.due_on && m.due_on <= soonLimit;
          return (
            <details key={m.id} className={`date-row${soon ? ' date-soon' : ''}`}>
              <summary>
                <div className="cal">{due ? <><small>{due.toFormat('LLL').toUpperCase()}</small><b>{due.toFormat('d')}</b></> : <><small>NO</small><b style={{ fontSize: 14 }}>DATE</b></>}</div>
                <div className="date-text"><strong>{m.title}</strong><span>{m.estimate ? 'Estimate · ' : ''}{m.detail}{m.due_on && m.due_on < today ? ' · overdue' : ''}</span></div>
              </summary>
              <div className="date-body">
                <form action={saveDate} className="form">
                  <input type="hidden" name="id" value={m.id} />
                  <label className="field">Title<input name="title" defaultValue={m.title} required maxLength={100} /></label>
                  <div className="two">
                    <label className="field">Date<input type="date" name="due_on" defaultValue={m.due_on ?? ''} /></label>
                    <label className="field">Note<input name="detail" defaultValue={m.detail ?? ''} maxLength={200} /></label>
                  </div>
                  <div className="btn-row"><button className="btn btn-primary btn-sm" type="submit">Save</button></div>
                </form>
                <div className="btn-row">
                  <form action={toggleDone}><input type="hidden" name="id" value={m.id} /><button className="btn btn-sm" type="submit">Mark done</button></form>
                  <Confirm action={deleteDate} message="Delete this date?" fields={{ id: m.id }}>Delete</Confirm>
                </div>
              </div>
            </details>
          );
        }) : <p className="empty">Nothing coming up. Add the dates your vet gives you below.</p>}
      </section>

      <details className="card">
        <summary style={{ fontWeight: 700, cursor: 'pointer', minHeight: 30, display: 'flex', alignItems: 'center' }}>+ Add a date</summary>
        <form action={addDate} className="form" style={{ marginTop: 12 }}>
          <label className="field">What<input name="title" required maxLength={100} placeholder="Vet visit, vaccine, deworming…" /></label>
          <div className="two">
            <label className="field">Date<input type="date" name="due_on" /></label>
            <label className="field">Note<input name="detail" maxLength={200} placeholder="Optional" /></label>
          </div>
          <button className="btn btn-primary" type="submit">Add</button>
        </form>
      </details>

      <section className="group" id="tips">
        <h2 className="label">This week at {weeks(s, now)} weeks</h2>
        {tipsFor(weeks(s, now)).map((t) => (
          <div key={t.id} className="card" style={{ padding: 14 }}>
            <strong style={{ display: 'block', fontSize: 15 }}>{t.title}</strong>
            <p className="small" style={{ margin: '4px 0 0', color: 'var(--soft)' }}>{t.text}</p>
            {t.task ? <form action={tipToTask} style={{ marginTop: 8 }}><input type="hidden" name="tip" value={t.id} /><button className="btn btn-sm" type="submit">Add as a daily task</button></form> : null}
          </div>
        ))}
      </section>

      {done.length ? (
        <section className="group">
          <h2 className="label">Done</h2>
          {done.map((m) => (
            <div className="done-line" key={m.id}>
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12l5 5 9-10" fill="none" stroke="#0f6e6a" strokeWidth="3" strokeLinecap="round" /></svg>
              <span><strong>{m.title}</strong> · {DateTime.fromISO(m.done_on).toFormat('LLL d')}</span>
              <form action={toggleDone}><input type="hidden" name="id" value={m.id} /><button className="link-btn" type="submit">Undo</button></form>
            </div>
          ))}
        </section>
      ) : null}
    </Shell>
  );
}
