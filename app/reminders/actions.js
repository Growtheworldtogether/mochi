'use server';
import { requireUser } from '@/lib/session';
import { putSettings } from '@/lib/settings';
import { q, run } from '@/lib/db';
import { parseTime, utc } from '@/lib/time';
import { CATEGORIES } from '@/lib/tasks';
import { ok, fail } from '@/lib/flash';

const pick = (v, allowed, def) => (allowed.includes(String(v)) ? String(v) : def);
const hm = (v) => (/^\d{2}:\d{2}$/.test(String(v)) ? String(v) : null);

export async function saveReminderSettings(form) {
  await requireUser();
  const qs = hm(form.get('quiet_start'));
  const qe = hm(form.get('quiet_end'));
  if (!qs || !qe) fail('/reminders', 'Pick both quiet-hours times.');
  await putSettings({
    reminders_on: form.get('reminders_on') ? '1' : '0',
    repeat_minutes: pick(form.get('repeat_minutes'), ['3', '5', '10', '15'], '5'),
    alarm_after: pick(form.get('alarm_after'), ['10', '15', '20', '30'], '15'),
    quiet_on: form.get('quiet_on') ? '1' : '0',
    quiet_start: qs, quiet_end: qe,
  });
  ok('/reminders', 'Reminder settings saved.');
}

function readTask(form, back) {
  const title = String(form.get('title') || '').trim().slice(0, 80);
  if (!title) fail(back, 'Give the task a name.');
  const every = Number(form.get('every_days'));
  if (![1, 2, 3, 7, 14, 30].includes(every)) fail(back, 'Pick how often.');
  const category = CATEGORIES[form.get('category')] ? String(form.get('category')) : 'care';
  const num = (k) => { const v = String(form.get(k) || '').trim(); return v === '' || !Number.isFinite(Number(v)) ? null : Math.max(0, Math.min(3650, Math.round(Number(v)))); };
  const from = num('from_weeks');
  const to = num('to_weeks');
  if (from !== null && to !== null && to <= from) fail(back, 'The end age must be after the start age.');
  // Shown as day numbers (day 1 = the day she came home), stored as days since then.
  const fd = num('from_day');
  const td = num('to_day');
  if (fd !== null && td !== null && td < fd) fail(back, 'The last day must be on or after the first day.');
  const times = new Map();
  for (let i = 0; i < 8; i++) {
    const raw = String(form.get(`at_${i}`) || '').trim();
    if (!raw) continue;
    const at = parseTime(raw);
    if (!at) fail(back, `"${raw}" is not a time. Write it like 7:00 or 5:30 pm.`);
    times.set(at, String(form.get(`label_${i}`) || '').trim().slice(0, 80) || null);
  }
  if (!times.size) fail(back, 'Give it at least one time.');
  const list = [...times.entries()].slice(0, every > 1 ? 1 : 8);
  return {
    task: { title, detail: String(form.get('detail') || '').trim().slice(0, 160) || null, category, every_days: every, from_weeks: from, to_weeks: to, from_days: fd !== null ? Math.max(0, fd - 1) : null, to_days: td,
      repeat_until_done: form.get('repeat_until_done') ? 1 : 0, alarm: form.get('alarm') ? 1 : 0, active: form.get('active') ? 1 : 0 },
    times: list,
  };
}

/** Keeps times that stay (so today's ticks and reminders stay with them), adds new ones, drops the rest. */
async function syncTimes(taskId, times, now) {
  const existing = await q('SELECT * FROM task_slots WHERE task_id = ?', [taskId]);
  const keep = [];
  for (const [at, label] of times) {
    const old = existing.find((x) => x.at === at);
    if (old) {
      await run('UPDATE task_slots SET label = ? WHERE id = ?', [label, old.id]);
      keep.push(old.id);
    } else {
      keep.push((await run('INSERT INTO task_slots (task_id, at, label, created_at) VALUES (?, ?, ?, ?)', [taskId, at, label, utc(now)])).id);
    }
  }
  for (const x of existing) {
    if (!keep.includes(x.id)) {
      await run('DELETE FROM task_logs WHERE task_slot_id = ?', [x.id]);
      await run('DELETE FROM reminders WHERE task_slot_id = ?', [x.id]);
      await run('DELETE FROM task_slots WHERE id = ?', [x.id]);
    }
  }
}

export async function saveTask(form) {
  const { now } = await requireUser();
  const id = Number(form.get('id')) || null;
  const back = id ? `/tasks/${id}` : '/tasks/new';
  const { task: t, times } = readTask(form, back);
  let taskId = id;
  if (id) {
    await run('UPDATE tasks SET title=?, detail=?, category=?, every_days=?, from_weeks=?, to_weeks=?, from_days=?, to_days=?, repeat_until_done=?, alarm=?, active=? WHERE id=?',
      [t.title, t.detail, t.category, t.every_days, t.from_weeks, t.to_weeks, t.from_days, t.to_days, t.repeat_until_done, t.alarm, t.active, id]);
  } else {
    const max = (await q('SELECT COALESCE(MAX(sort), 0) AS m FROM tasks'))[0].m;
    taskId = (await run('INSERT INTO tasks (title, detail, category, every_days, from_weeks, to_weeks, from_days, to_days, repeat_until_done, alarm, active, sort, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',
      [t.title, t.detail, t.category, t.every_days, t.from_weeks, t.to_weeks, t.from_days, t.to_days, t.repeat_until_done, t.alarm, t.active, Number(max) + 1, utc(now)])).id;
  }
  await syncTimes(taskId, times, now);
  ok('/reminders', id ? 'Saved.' : 'Task added.');
}

export async function deleteTask(form) {
  await requireUser();
  const id = Number(form.get('id'));
  for (const s of await q('SELECT id FROM task_slots WHERE task_id = ?', [id])) {
    await run('DELETE FROM reminders WHERE task_slot_id = ?', [s.id]);
  }
  await run('DELETE FROM task_logs WHERE task_id = ?', [id]);
  await run('DELETE FROM task_slots WHERE task_id = ?', [id]);
  await run('DELETE FROM tasks WHERE id = ?', [id]);
  ok('/reminders', 'Task deleted.');
}
