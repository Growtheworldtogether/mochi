// What is due on a day: every time of every daily task that fits her age, plus each "every N days" task whose turn
// has come. Nothing is stored for a day until something is ticked off.
import { DateTime } from 'luxon';
import { q, run } from './db.js';
import { at, utc, fromUtc } from './time.js';
import { stage, fitsAge } from './kitten.js';
import { allTasks } from './tasks.js';
import { iconFor } from './icons.js';

export const SOON = 30; // minutes before its time that a task moves into "Now"

export async function items(s, now) {
  const tz = now.zoneName;
  const day = now.startOf('day');
  const date = day.toISODate();
  const [w, d] = stage(s, day);
  const [all, todayLogs] = await Promise.all([allTasks(), q('SELECT * FROM task_logs WHERE for_date = ?', [date])]);
  const tasks = all.filter((t) => t.active && fitsAge(t, w, d));
  const logs = new Map(todayLogs.map((l) => [l.task_slot_id, l]));
  // Only "every N days" tasks need their last time; one query, and the index keeps it to a row per task.
  const ids = tasks.filter((x) => x.every_days > 1).map((x) => x.id);
  const lastDone = new Map(ids.length ? (await q(`SELECT task_id, MAX(for_date) AS last FROM task_logs WHERE task_id IN (${ids.map(() => '?').join(',')}) GROUP BY task_id`, ids)).map((r) => [r.task_id, r.last]) : []);

  const out = [];
  for (const t of tasks) {
    if (t.every_days <= 1) {
      for (const slot of t.slots) {
        // A time added after it had already passed that day starts the next day, so a new plan does not open with everything late.
        if (at(day, slot.at) < fromUtc(slot.created_at, tz) && !logs.has(slot.id)) continue;
        out.push(item(t, slot, day, at(day, slot.at), logs.get(slot.id), now));
      }
      continue;
    }
    const slot = t.slots[0];
    if (!slot) continue;
    if (logs.has(slot.id)) {
      out.push(item(t, slot, day, at(day, slot.at), logs.get(slot.id), now));
      continue;
    }
    const due = nextDay(t, slot, lastDone.get(t.id), tz);
    if (due <= day) out.push(item(t, slot, day, at(due, slot.at), null, now));
  }
  return out.sort((a, b) => a.dueAt - b.dueAt);
}

/** The day an "every N days" task is next due: N days after it was last done, or the day it was added. */
export function nextDay(t, slot, last, tz) {
  if (last) return DateTime.fromISO(last, { zone: tz }).startOf('day').plus({ days: t.every_days });
  const created = fromUtc(t.created_at, tz);
  // start_after: days to wait before the first one, so a new plan does not open with every chore at once.
  if (t.start_after) return created.startOf('day').plus({ days: t.start_after });
  let first = created.startOf('day');
  if (at(first, slot.at) < created) first = first.plus({ days: 1 });
  return first;
}

function item(t, slot, day, dueAt, log, now) {
  const lateBy = Math.floor(now.diff(dueAt, 'minutes').minutes);
  const state = log ? 'done' : lateBy >= 1 ? 'late' : lateBy >= -SOON ? 'now' : 'later';
  return {
    key: `${slot.id}-${day.toISODate()}`,
    taskId: t.id,
    slotId: slot.id,
    name: slot.label || t.title,
    detail: t.detail,
    date: day.toISODate(),
    dueAt,
    done: !!log,
    doneAt: log ? fromUtc(log.done_at, now.zoneName) : null,
    doneBy: log?.done_by ?? null,
    icon: iconFor(t, slot.label || ''),
    category: t.category,
    state,
    lateMin: Math.max(0, lateBy),
    daily: t.every_days <= 1,
    alarm: t.alarm,
    repeat: t.repeat_until_done,
  };
}

export function summary(list) {
  return { done: list.filter((i) => i.done).length, total: list.length, late: list.filter((i) => i.state === 'late').length };
}

export function mood(sum) {
  return sum.late ? 'hungry' : sum.total && sum.done === sum.total ? 'sleepy' : 'happy';
}

/** For the page's script: plain values only. */
export function forClient(list) {
  return list.map((i) => ({
    key: i.key, slotId: i.slotId, name: i.name, detail: i.detail, state: i.state, done: i.done,
    time: i.dueAt.toFormat('h:mm a'), block: block(i.dueAt.hour), day: i.dueAt.hasSame(DateTime.now().setZone(i.dueAt.zoneName), 'day') ? null : i.dueAt.toFormat('LLL d'),
    lateMin: i.lateMin, doneAt: i.doneAt ? i.doneAt.toFormat('h:mm a') : null, doneBy: i.doneBy, icon: i.icon, category: i.category, weigh: isWeigh(i.name),
  }));
}

/** The "Weigh her" task: tapping it asks for the weight, and saving a weight ticks it off. */
export const isWeigh = (name) => /^weigh\b/i.test(String(name || '').trim());

/** Tick off today's weigh task, if one is on today's list. Called when a weight is saved. */
export async function tickWeigh(s, now, by = null) {
  const list = await items(s, now);
  const due = list.filter((i) => !i.done && isWeigh(i.name));
  for (const i of due) await markDone({ id: i.slotId, task_id: i.taskId }, now, by);
  return due.length;
}

/** Parts of the day for the Later list. */
export function block(hour) {
  return hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : hour < 20 ? 'Evening' : 'Bedtime';
}

export async function slotById(id) {
  const slot = (await q('SELECT * FROM task_slots WHERE id = ?', [Number(id)]))[0];
  return slot ?? null;
}

export async function markDone(slot, now, by = null) {
  await run('INSERT INTO task_logs (task_id, task_slot_id, for_date, done_at, done_by) VALUES (?, ?, ?, ?, ?) ON CONFLICT(task_slot_id, for_date) DO NOTHING',
    [slot.task_id, slot.id, now.toISODate(), utc(now), by]);
}

/** Tick off, or un-tick, for today. Returns whether it is now done. */
export async function toggle(slot, now, by = null) {
  const r = await run('DELETE FROM task_logs WHERE task_slot_id = ? AND for_date = ?', [slot.id, now.toISODate()]);
  if (r.changed) return false;
  await markDone(slot, now, by);
  return true;
}
