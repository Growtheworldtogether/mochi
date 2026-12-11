// Called every minute by cron-job.org. Each task that is due and not done gets a phone alert through ntfy; tasks set
// to "repeat until done" get another every few minutes until they are ticked off or snoozed.
import { one, run } from './db.js';
import { on } from './settings.js';
import { items } from './today.js';
import { span, utc, fromUtc } from './time.js';

let send = (url, init) => fetch(url, init);
/** Tests swap the network call. */
export function useFetch(f) { send = f; }

async function reminderRow(slotId, date) {
  return (await one('SELECT * FROM reminders WHERE task_slot_id = ? AND for_date = ?', [slotId, date]))
    ?? { task_slot_id: slotId, for_date: date, sent_count: 0, last_sent_at: null, snoozed_until: null, alarm_at: null, isNew: true };
}

async function saveRow(r) {
  await run(
    `INSERT INTO reminders (task_slot_id, for_date, sent_count, last_sent_at, snoozed_until, alarm_at) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(task_slot_id, for_date) DO UPDATE SET sent_count = excluded.sent_count, last_sent_at = excluded.last_sent_at,
     snoozed_until = excluded.snoozed_until, alarm_at = excluded.alarm_at`,
    [r.task_slot_id, r.for_date, r.sent_count, r.last_sent_at, r.snoozed_until, r.alarm_at],
  );
}

export function quiet(now, s) {
  if (!on(s.quiet_on)) return false;
  const t = now.toFormat('HH:mm');
  const [a, b] = [s.quiet_start, s.quiet_end];
  return a <= b ? t >= a && t < b : t >= a || t < b;
}

/** Returns how many alerts went out. */
export async function runReminders(s, now, baseUrl) {
  if (!on(s.reminders_on) || !s.ntfy_topic) return 0;
  const every = Math.max(1, Number(s.repeat_minutes) || 5);
  const isQuiet = quiet(now, s);
  const tz = now.zoneName;
  let sent = 0;
  for (const it of await items(s, now)) {
    if (it.done || (it.state !== 'late' && it.dueAt > now)) continue;
    if (isQuiet && !it.alarm) continue;
    const r = await reminderRow(it.slotId, it.date);
    const snoozed = fromUtc(r.snoozed_until, tz);
    const last = fromUtc(r.last_sent_at, tz);
    if (snoozed && snoozed > now) continue;
    const due = r.sent_count === 0
      || (it.repeat && last && last.plus({ minutes: every }) <= now)
      || (snoozed && snoozed <= now && last && last < snoozed);
    if (!due) continue;
    if (await alert(it, r.sent_count + 1, s, baseUrl)) {
      r.sent_count += 1;
      r.last_sent_at = utc(now);
      await saveRow(r);
      sent++;
    }
  }
  return sent;
}

export async function snooze(slot, minutes, now) {
  const r = await reminderRow(slot.id, now.toISODate());
  r.snoozed_until = utc(now.plus({ minutes }));
  await saveRow(r);
}

/** For the iPhone Shortcut: the first alarm task still not done this many minutes after its time. Each rings once. */
export async function alarmDue(s, now) {
  const after = Math.max(1, Number(s.alarm_after) || 15);
  for (const it of await items(s, now)) {
    if (it.done || !it.alarm || it.lateMin < after) continue;
    const r = await reminderRow(it.slotId, it.date);
    const snoozed = fromUtc(r.snoozed_until, now.zoneName);
    if (r.alarm_at || (snoozed && snoozed > now)) continue;
    r.alarm_at = utc(now);
    await saveRow(r);
    return it;
  }
  return null;
}

/** One alert, with Mark done and Snooze buttons that work straight from the notification. */
export function alert(it, number, s, baseUrl) {
  const path = `${it.slotId}/${it.date}`;
  const auth = { Authorization: `Bearer ${s.api_token}` };
  const lower = it.name.charAt(0).toLowerCase() + it.name.slice(1);
  const message = number === 1
    ? `Time for ${lower}.${it.detail ? ` ${it.detail}` : ''}`
    : `Still not done, ${span(it.lateMin)} late. Reminder ${number}.${it.repeat ? ' This repeats until you tick it off.' : ''}`;
  return publish({
    title: `${s.kitten_name}: ${it.name}`,
    message,
    priority: number === 1 ? 4 : 5,
    tags: ['cat'],
    click: `${baseUrl}/`,
    actions: [
      { action: 'http', label: 'Mark done', url: `${baseUrl}/api/done/${path}`, method: 'POST', headers: auth, clear: true },
      { action: 'http', label: 'Snooze 10 min', url: `${baseUrl}/api/snooze/${path}`, method: 'POST', headers: auth, clear: true },
    ],
  }, s);
}

export async function publish(payload, s) {
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (s.ntfy_token) headers.Authorization = `Bearer ${s.ntfy_token}`;
    const res = await send(s.ntfy_server.replace(/\/+$/, ''), { method: 'POST', headers, body: JSON.stringify({ topic: s.ntfy_topic, ...payload }) });
    if (!res.ok) console.warn('ntfy refused an alert', res.status);
    return res.ok;
  } catch (e) {
    console.warn('ntfy could not be reached:', e.message);
    return false;
  }
}
