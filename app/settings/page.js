import Link from 'next/link';
import { DateTime } from 'luxon';
import { isNight } from '@/lib/night';
import Shell, { Chevron } from '@/components/Shell';
import CopyBox from '@/components/CopyBox';
import Confirm from '@/components/Confirm';
import { requireUser, baseUrl } from '@/lib/session';
import { allTasks } from '@/lib/tasks';
import { stage, fitsAge } from '@/lib/kitten';
import { pretty } from '@/lib/time';
import { widgetScript } from '@/lib/widgetScript';
import { saveProfile, testAlert, newKey, addPerson, removePerson, changePassword } from './actions';
import PhotoButton from '@/components/PhotoButton';
import { q } from '@/lib/db';
import { signOut } from '../login/actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Settings' };

export default async function Settings({ searchParams }) {
  const sp = await searchParams;
  const { s, now, me } = await requireUser();
  const people = await q('SELECT id, name, owner FROM people ORDER BY owner DESC, id');
  const url = await baseUrl();
  const [w, d] = stage(s, now);
  const after = Number(s.alarm_after) || 15;
  const alarmTimes = [...new Set((await allTasks()).filter((t) => t.active && t.alarm && fitsAge(t, w, d))
    .flatMap((t) => t.slots).map((x) => { const [h, m] = x.at.split(':').map(Number); const d = now.set({ hour: h, minute: m }).plus({ minutes: after }); return d.toFormat('HH:mm'); }))].sort().map(pretty);
  const cronUrl = `${url}/api/cron?token=${s.api_token}`;
  const alarmUrl = `${url}/api/alarm?token=${s.api_token}`;
  const zones = Intl.supportedValuesOf('timeZone');

  return (
    <Shell active="settings" ok={sp.ok} error={sp.error} night={isNight(now)}>
      <header><h1 style={{ fontSize: 30, fontWeight: 800, letterSpacing: '-.5px' }}>Settings</h1></header>

      <nav className="menu" aria-label="Settings pages">
        <Link href="/reminders"><span>Reminders and tasks<small>Times, repeats, alarm, quiet hours</small></span><Chevron /></Link>
        <Link href="/food"><span>Food &amp; supplies<small>Portions, label photos, running-low reminders</small></span><Chevron /></Link>
        <Link href="/vet"><span>Vet card<small>Vet phone, records, dangers</small></span><Chevron /></Link>
        <a href="#people"><span>People<small>Let someone else help with her</small></span></a>
        <Link href="/system"><span>Updates<small>Check for and install new versions</small></span><Chevron /></Link>
        <a href="#cron"><span>Every-minute check<small>Free cron-job.org: makes the reminders run</small></span></a>
        <a href="#alerts"><span>Phone alerts<small>Set up once with the free ntfy app</small></span></a>
        <a href="#widget"><span>Home screen widget</span></a>
        <a href="#alarm"><span>Alarm backup<small>An iPhone Shortcut that rings when a meal is missed</small></span></a>
      </nav>

      <section className="card" id="photo" style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
        <span className="avatar" style={{ width: 64, height: 64 }}>{s.photo_id ? <img src={`/photo/${s.photo_id}`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : null}</span>
        <div style={{ flex: 1, marginTop: 0 }}><strong style={{ display: 'block' }}>Her photo</strong><small className="muted">Shown next to her name.</small><div style={{ marginTop: 8 }}><PhotoButton purpose="avatar" label={s.photo_id ? 'Change photo' : 'Add a photo'} className="btn btn-sm btn-primary" /></div></div>
      </section>

      <form action={saveProfile} className="card form">
        <h2>{s.kitten_name}</h2>
        <div className="two">
          <label className="field">Name<input name="kitten_name" defaultValue={s.kitten_name} required maxLength={40} /></label>
          <label className="field">Birth date<input type="date" name="kitten_birth" defaultValue={s.kitten_birth ?? ''} max={now.toISODate()} /></label>
        </div>
        <div className="two">
          <label className="field">Breed<input name="kitten_breed" defaultValue={s.kitten_breed ?? ''} maxLength={60} /></label>
          <label className="field">Came home<input type="date" name="came_home" defaultValue={s.came_home ?? ''} max={now.toISODate()} /></label>
        </div>
        <label className="field">Your time zone<select name="timezone" defaultValue={s.timezone}>{zones.map((z) => <option key={z} value={z}>{z.replaceAll('_', ' ')}</option>)}</select></label>
        <details>
          <summary className="small" style={{ cursor: 'pointer', fontWeight: 600 }}>Alert server (leave as is unless you run your own)</summary>
          <div className="form" style={{ marginTop: 10 }}>
            <label className="field">ntfy server<input name="ntfy_server" defaultValue={s.ntfy_server} required /></label>
            <label className="field">Topic<input name="ntfy_topic" defaultValue={s.ntfy_topic ?? ''} required /><small>Keep it hard to guess: anyone who knows it can read her alerts.</small></label>
            <label className="field">Access token (optional)<input name="ntfy_token" defaultValue={s.ntfy_token ?? ''} autoComplete="off" /></label>
          </div>
        </details>
        <button className="btn btn-primary btn-block" type="submit">Save</button>
      </form>

      <section className="card" id="cron">
        <h2>Every-minute check</h2>
        <p className="small muted" style={{ margin: 0 }}>Reminders only go out if something checks the app every minute. cron-job.org does that for free.</p>
        <ol className="steps">
          <li>Sign up at <strong>cron-job.org</strong> and choose <strong>Create cronjob</strong>.</li>
          <li>Paste this address as the URL:<CopyBox value={cronUrl} label="Every-minute check address" /></li>
          <li>Set it to run <strong>every 1 minute</strong>, and turn on email alerts for failures.</li>
        </ol>
        <p className="small muted" style={{ margin: 0 }}>{!s.last_cron ? 'No check has arrived yet.' : now.diff(DateTime.fromISO(s.last_cron), 'minutes').minutes < 3 ? 'Last check: just now. It works.' : `Last check: ${DateTime.fromISO(s.last_cron).setZone(s.timezone).toFormat('LLL d, h:mm a')}. Check cron-job.org.`}</p>
      </section>

      <section className="card" id="alerts">
        <h2>Phone alerts</h2>
        <ol className="steps">
          <li>Install <strong>ntfy</strong> from the App Store. It&apos;s free.</li>
          <li>Open it, tap <strong>+</strong>, and type this topic exactly:<CopyBox value={s.ntfy_topic ?? ''} label="Topic" /></li>
          {s.ntfy_server.replace(/\/+$/, '') !== 'https://ntfy.sh' ? <li>Turn on <strong>Use another server</strong> and enter {s.ntfy_server}.</li> : null}
          <li>Tap <strong>Subscribe</strong> and allow notifications.</li>
          <li>In the iPhone&apos;s <strong>Settings › Notifications › ntfy</strong>, turn on Sounds and <strong>Time Sensitive Notifications</strong>. In each Focus you use, allow ntfy too.</li>
        </ol>
        <form action={testAlert}><button className="btn btn-block" type="submit">Send a test alert</button></form>
      </section>

      <section className="card">
        <h2>Put the app on your home screen</h2>
        <p className="small muted" style={{ margin: 0 }}>Open this page in Safari, tap the Share button, then <strong>Add to Home Screen</strong>. It opens full screen like an app.</p>
      </section>

      <section className="card" id="widget">
        <h2>Home screen widget</h2>
        <ol className="steps">
          <li>Install <strong>Scriptable</strong> from the App Store (free).</li>
          <li>Copy the script. In Scriptable tap <strong>+</strong>, paste it, and name it {s.kitten_name}.</li>
          <li>On the home screen, press and hold, tap <strong>Edit › Add Widget</strong>, pick Scriptable (small or medium), then tap the widget and choose the {s.kitten_name} script.</li>
        </ol>
        <div className="btn-row"><CopyBox big value={widgetScript(url, s.api_token, s.kitten_name)} label="Copy script" /><a className="btn btn-sm" href="/widget.js">Open as text</a></div>
      </section>

      <section className="card" id="alarm">
        <h2>Alarm backup</h2>
        <p className="small muted" style={{ margin: 0 }}>For tasks set to ring the alarm. Your iPhone checks a little after each one, and starts a 1-second timer, which rings like an alarm, only if it&apos;s still not done.</p>
        <ol className="steps">
          <li>Open <strong>Shortcuts › Automation › +</strong>, choose <strong>Time of Day</strong>, set the first time below, Daily, and <strong>Run Immediately</strong>.</li>
          <li>Add <strong>Get Contents of URL</strong> with this address:<CopyBox value={alarmUrl} label="Alarm check address" /></li>
          <li>Add <strong>Get Dictionary Value</strong>, Key: <strong>ring</strong>.</li>
          <li>Add <strong>If</strong>: Dictionary Value <strong>has any value</strong>. Inside it (between If and Otherwise), add <strong>Start Timer</strong> for 1 second.</li>
          <li>Make the same automation for each time: <strong>{alarmTimes.length ? alarmTimes.join(', ') : 'none yet: no task rings the alarm'}</strong>. When her meal times change, these change too.</li>
        </ol>
      </section>

      <section className="card" id="people">
        <h2>People</h2>
        <p className="small muted" style={{ margin: 0 }}>Each person signs in with their own name and password. Ticks show who did them. To get the alerts too, they subscribe to the same ntfy topic as above.</p>
        <div className="menu" style={{ boxShadow: 'none', border: '1.5px solid var(--line)' }}>
          {people.map((p) => (
            <div key={p.id} className="item">
              <span style={{ flex: 1 }}>{p.name}{p.id === me.id ? ' (you)' : ''}{p.owner ? <small>Owner</small> : null}</span>
              {!p.owner && p.id !== me.id ? <Confirm action={removePerson} message={`Stop ${p.name} signing in?`} fields={{ id: p.id }} className="link-btn">Remove</Confirm> : null}
            </div>
          ))}
        </div>
        <details>
          <summary className="small" style={{ cursor: 'pointer', fontWeight: 600 }}>+ Add a person</summary>
          <form action={addPerson} className="form" style={{ marginTop: 10 }}>
            <div className="two">
              <label className="field">Name<input name="name" required maxLength={30} /></label>
              <label className="field">Their password<input name="password" type="password" required minLength={10} autoComplete="new-password" /></label>
            </div>
            <button className="btn btn-primary" type="submit">Add</button>
          </form>
        </details>
        <details>
          <summary className="small" style={{ cursor: 'pointer', fontWeight: 600 }}>Change my password</summary>
          <form action={changePassword} className="form" style={{ marginTop: 10 }}>
            <div className="two">
              <label className="field">Current<input name="current" type="password" required autoComplete="current-password" /></label>
              <label className="field">New<input name="password" type="password" required minLength={10} autoComplete="new-password" /></label>
            </div>
            <button className="btn" type="submit">Change password</button>
          </form>
        </details>
      </section>

      <section className="card">
        <h2>Secret key</h2>
        <p className="small muted" style={{ margin: 0 }}>cron-job.org, the widget and the Shortcut use a secret key that&apos;s part of the addresses above. If someone else might have it, make a new one, then update all three.</p>
        <Confirm action={newKey} message="Make a new key? cron-job.org, the widget and the Shortcut stop working until you update them." className="btn btn-sm">Make a new key</Confirm>
      </section>

      <form action={signOut}><button className="btn btn-block" type="submit">Sign out</button></form>
    </Shell>
  );
}
