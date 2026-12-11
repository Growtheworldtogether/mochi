import Link from 'next/link';
import Shell from '@/components/Shell';
import Confirm from '@/components/Confirm';
import { CATEGORIES } from '@/lib/tasks';
import { pretty } from '@/lib/time';
import { saveTask, deleteTask } from '@/app/reminders/actions';

const OFTEN = [[1, 'Every day'], [2, 'Every 2 days'], [3, 'Every 3 days'], [7, 'Every week'], [14, 'Every 2 weeks'], [30, 'Every 30 days']];

export default function TaskForm({ task, error }) {
  const times = task.slots.map((x) => ({ at: pretty(x.at), label: x.label ?? '' }));
  while (times.length < Math.max(4, task.slots.length + 2) && times.length < 8) times.push({ at: '', label: '' });
  return (
    <Shell active="settings" error={error}>
      <header>
        <div className="kicker"><Link href="/reminders">Reminders and tasks</Link></div>
        <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-.5px' }}>{task.id ? task.title : 'New task'}</h1>
      </header>
      <form action={saveTask} className="card form">
        {task.id ? <input type="hidden" name="id" value={task.id} /> : null}
        <label className="field">Name<input name="title" defaultValue={task.title} required maxLength={80} /></label>
        <label className="field">Note (optional)<input name="detail" defaultValue={task.detail ?? ''} maxLength={160} placeholder="Shown under the name and in the alert" /></label>
        <div className="two">
          <label className="field">Kind<select name="category" defaultValue={task.category}>{Object.entries(CATEGORIES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          <label className="field">How often<select name="every_days" defaultValue={String(task.every_days)}>{OFTEN.map(([d, l]) => <option key={d} value={d}>{l}</option>)}</select></label>
        </div>
        <fieldset style={{ border: 0, margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <legend className="field" style={{ padding: 0, marginBottom: 6 }}>Times <small style={{ fontWeight: 500, color: 'var(--muted)' }}>(a task done every few days uses the first time only)</small></legend>
          {times.map((t, i) => (
            <div className="two" key={i} style={{ gridTemplateColumns: '110px 1fr' }}>
              <input className="input" name={`at_${i}`} defaultValue={t.at} placeholder="7:00 am" aria-label={`Time ${i + 1}`} />
              <input className="input" name={`label_${i}`} defaultValue={t.label} placeholder="Name for this time (optional)" aria-label={`Name for time ${i + 1}`} maxLength={80} />
            </div>
          ))}
          <small className="muted">Leave a row empty to remove that time.</small>
        </fieldset>
        <label className="switch"><span>Repeat until done<small>Alerts come back every few minutes until you tick it off</small></span><input type="checkbox" name="repeat_until_done" value="1" defaultChecked={task.repeat_until_done} /></label>
        <label className="switch"><span>Also ring the alarm<small>If it is still not done after the time set in Reminders</small></span><input type="checkbox" name="alarm" value="1" defaultChecked={task.alarm} /></label>
        <label className="switch"><span>On<small>Turn off to pause this task without deleting it</small></span><input type="checkbox" name="active" value="1" defaultChecked={task.active} /></label>
        <details>
          <summary className="small" style={{ cursor: 'pointer', fontWeight: 600 }}>Only at certain ages or days</summary>
          <div className="two" style={{ marginTop: 10 }}>
            <label className="field">From (weeks old)<input type="number" name="from_weeks" min="0" max="520" defaultValue={task.from_weeks ?? ''} /></label>
            <label className="field">Until (weeks old)<input type="number" name="to_weeks" min="1" max="520" defaultValue={task.to_weeks ?? ''} /></label>
            <label className="field">From day home<input type="number" name="from_day" min="1" max="3650" defaultValue={task.from_days != null ? task.from_days + 1 : ''} /><small>Day 1 is the day she came home</small></label>
            <label className="field">Until day home<input type="number" name="to_day" min="1" max="3650" defaultValue={task.to_days ?? ''} /><small>Last day it shows</small></label>
          </div>
        </details>
        <button className="btn btn-primary btn-block" type="submit">Save</button>
      </form>
      {task.id ? <Confirm action={deleteTask} message="Delete this task and its history?" fields={{ id: task.id }} className="btn btn-danger btn-block">Delete task</Confirm> : null}
    </Shell>
  );
}
