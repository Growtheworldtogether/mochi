import Link from 'next/link';
import { isNight } from '@/lib/night';
import Shell, { Chevron } from '@/components/Shell';
import { requireUser } from '@/lib/session';
import { on } from '@/lib/settings';
import { allTasks, scheduleText, ageText } from '@/lib/tasks';
import { stage, fitsAge } from '@/lib/kitten';
import { saveReminderSettings } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Reminders' };

function Seg({ name, values, current }) {
  return <div className="seg">{values.map((m) => <label key={m}><input type="radio" name={name} value={m} defaultChecked={Number(current) === m} /><span>{m} min</span></label>)}</div>;
}

export default async function Reminders({ searchParams }) {
  const sp = await searchParams;
  const { s, now } = await requireUser();
  const [w, d] = stage(s, now);
  const tasks = await allTasks();
  const current = tasks.filter((t) => fitsAge(t, w, d));
  const other = tasks.filter((t) => !fitsAge(t, w, d));

  return (
    <Shell active="settings" ok={sp.ok} error={sp.error} night={isNight(now)}>
      <header>
        <div className="kicker"><Link href="/settings">Settings</Link></div>
        <h1 style={{ fontSize: 30, fontWeight: 800, letterSpacing: '-.5px' }}>Reminders and tasks</h1>
      </header>

      <form action={saveReminderSettings} className="card form">
        <label className="switch"><span>Phone alerts<small>Sent through the ntfy app. Set it up in Settings.</small></span><input type="checkbox" name="reminders_on" value="1" defaultChecked={on(s.reminders_on)} /></label>
        <fieldset style={{ border: 0, margin: 0, padding: 0 }}><legend className="field" style={{ padding: 0, marginBottom: 6 }}>Repeat a task that is not done every</legend><Seg name="repeat_minutes" values={[3, 5, 10, 15]} current={s.repeat_minutes} /></fieldset>
        <fieldset style={{ border: 0, margin: 0, padding: 0 }}><legend className="field" style={{ padding: 0, marginBottom: 6 }}>Ring the alarm when a task is late by</legend><Seg name="alarm_after" values={[10, 15, 20, 30]} current={s.alarm_after} /></fieldset>
        <label className="switch"><span>Quiet hours<small>No alerts, except tasks that ring the alarm (her meals)</small></span><input type="checkbox" name="quiet_on" value="1" defaultChecked={on(s.quiet_on)} /></label>
        <div className="two">
          <label className="field">From<input type="time" name="quiet_start" defaultValue={s.quiet_start} required /></label>
          <label className="field">To<input type="time" name="quiet_end" defaultValue={s.quiet_end} required /></label>
        </div>
        <button className="btn btn-primary btn-block" type="submit">Save</button>
      </form>

      <section className="group">
        <h2 className="label">Her tasks now</h2>
        <div className="menu">
          {current.map((t) => (
            <Link key={t.id} href={`/tasks/${t.id}`}>
              <span>{t.title}<small>{scheduleText(t)}{ageText(t) ? ` · ${ageText(t)}` : ''}</small>
                <span className="tags">
                  {!t.active ? <span className="tag">Off</span> : null}
                  {t.repeat_until_done ? <span className="tag tag-on">Repeats until done</span> : <span className="tag">One reminder</span>}
                  {t.alarm ? <span className="tag tag-hot">+ Alarm</span> : null}
                </span>
              </span>
              <Chevron />
            </Link>
          ))}
        </div>
        <Link className="btn" href="/tasks/new">+ Add a task</Link>
      </section>

      {other.length ? (
        <section className="group">
          <h2 className="label">For other ages or later</h2>
          <div className="menu">
            {other.map((t) => <Link key={t.id} href={`/tasks/${t.id}`}><span>{t.title}<small>{ageText(t)} · {scheduleText(t)}</small></span><Chevron /></Link>)}
          </div>
        </section>
      ) : null}
    </Shell>
  );
}
