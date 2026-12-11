import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@libsql/client';
import { DateTime } from 'luxon';
import { useClient, run, q } from '../lib/db.js';
import { getSettings, putSettings } from '../lib/settings.js';
import { seed } from '../lib/defaults.js';
import { items, toggle, markDone, slotById, summary } from '../lib/today.js';
import { runReminders, snooze, alarmDue, useFetch } from '../lib/reminders.js';
import { warnings } from '../lib/health.js';
import { parseTime, span } from '../lib/time.js';

const TZ = 'America/New_York';
const at = (s) => DateTime.fromISO(s, { zone: TZ });
const BIRTH = at('2026-10-13');
let sent;
let s;

beforeEach(async () => {
  useClient(createClient({ url: ':memory:' }));
  await putSettings({ kitten_name: 'Mochi', kitten_birth: '2026-10-13', timezone: TZ, api_token: 'tok-123', ntfy_topic: 'mochi-abc', quiet_on: '0' });
  await seed(BIRTH, at('2026-12-11T06:00'));
  s = await getSettings();
  sent = [];
  useFetch(async (url, init) => { sent.push({ url, ...JSON.parse(init.body) }); return { ok: true, status: 200 }; });
});

const names = async (when) => (await items(s, at(when))).map((i) => i.name);
const find = async (when, name) => (await items(s, at(when))).find((i) => i.name === name);
const titles = (t) => sent.filter((x) => x.title === `Mochi: ${t}`);

test('meals follow her age', async () => {
  const now = await names('2026-12-11T06:00');
  assert.ok(['Breakfast', 'Lunch', 'Dinner', 'Night meal'].every((n) => now.includes(n)));
  const later = await names(BIRTH.plus({ weeks: 12 }).set({ hour: 6 }).toISO());
  assert.ok(!later.includes('Night meal'));
  assert.ok(['Breakfast', 'Lunch', 'Dinner'].every((n) => later.includes(n)));
});

test('a plan made in the afternoon does not start with everything late', async () => {
  useClient(createClient({ url: ':memory:' }));
  await putSettings({ kitten_birth: '2026-10-13', timezone: TZ });
  await seed(BIRTH, at('2026-12-11T16:40'));
  const list = await items(s, at('2026-12-11T16:40'));
  assert.equal(list.filter((i) => i.state === 'late').length, 0);
  assert.ok(list.some((i) => i.name === 'Dinner'));
  assert.ok(!list.some((i) => i.name === 'Breakfast' || i.name === 'Wash food and water bowls'));
  // Tomorrow everything is there.
  assert.ok((await names('2026-12-12T06:00')).includes('Breakfast'));
});

test('ticking off and undoing', async () => {
  const b = await find('2026-12-11T07:20', 'Breakfast');
  assert.equal(b.state, 'late');
  assert.equal(b.lateMin, 20);
  const slot = await slotById(b.slotId);
  assert.equal(await toggle(slot, at('2026-12-11T07:21')), true);
  assert.equal(summary(await items(s, at('2026-12-11T07:22'))).done, 1);
  assert.equal(await toggle(slot, at('2026-12-11T07:23')), false);
  assert.equal(summary(await items(s, at('2026-12-11T07:24'))).done, 0);
});

test('every few days tasks come back after they are done', async () => {
  const n = 'Wash food and water bowls';
  const w = await find('2026-12-11T09:30', n);
  await markDone(await slotById(w.slotId), at('2026-12-11T09:30'));
  assert.ok(!(await names('2026-12-12T10:00')).includes(n));
  assert.ok(!(await names('2026-12-13T10:00')).includes(n));
  assert.equal((await find('2026-12-14T10:00', n)).state, 'late');
});

test('reminders repeat until done, then stop', async () => {
  await runReminders(s, at('2026-12-11T07:00'), 'https://mochi.example');
  const first = titles('Breakfast')[0];
  assert.ok(first);
  assert.equal(first.topic, 'mochi-abc');
  assert.equal(first.priority, 4);
  const b = await find('2026-12-11T07:00', 'Breakfast');
  assert.equal(first.actions[0].url, `https://mochi.example/api/done/${b.slotId}/2026-12-11`);
  assert.equal(first.actions[0].headers.Authorization, 'Bearer tok-123');

  await runReminders(s, at('2026-12-11T07:03'), 'https://mochi.example');
  assert.equal(titles('Breakfast').length, 1);
  await runReminders(s, at('2026-12-11T07:05'), 'https://mochi.example');
  assert.equal(titles('Breakfast').length, 2);
  const second = titles('Breakfast')[1];
  assert.equal(second.priority, 5);
  assert.match(second.message, /Still not done, 5 min late\. Reminder 2/);

  await markDone(await slotById(b.slotId), at('2026-12-11T07:06'));
  await runReminders(s, at('2026-12-11T07:30'), 'https://mochi.example');
  assert.equal(titles('Breakfast').length, 2);
});

test('one-reminder tasks are not repeated', async () => {
  await runReminders(s, at('2026-12-11T20:00'), 'https://x');
  await runReminders(s, at('2026-12-11T20:30'), 'https://x');
  assert.equal(titles('Brush coat, wipe eyes').length, 1);
});

test('quiet hours hold back everything but alarm tasks', async () => {
  await putSettings({ quiet_on: '1', quiet_start: '19:00', quiet_end: '23:30' });
  s = await getSettings();
  await runReminders(s, at('2026-12-11T22:00'), 'https://x');
  assert.equal(titles('Night meal').length, 1);
  assert.equal(titles('Scoop litter (evening)').length, 0);
});

test('quiet hours across midnight', async () => {
  await putSettings({ quiet_on: '1', quiet_start: '23:00', quiet_end: '06:30' });
  s = await getSettings();
  const { quiet } = await import('../lib/reminders.js');
  assert.equal(quiet(at('2026-12-11T23:30'), s), true);
  assert.equal(quiet(at('2026-12-11T03:00'), s), true);
  assert.equal(quiet(at('2026-12-11T07:00'), s), false);
});

test('snooze holds alerts back for 10 minutes', async () => {
  await runReminders(s, at('2026-12-11T07:00'), 'https://x');
  const b = await find('2026-12-11T07:01', 'Breakfast');
  await snooze(await slotById(b.slotId), 10, at('2026-12-11T07:01'));
  await runReminders(s, at('2026-12-11T07:08'), 'https://x');
  assert.equal(titles('Breakfast').length, 1);
  await runReminders(s, at('2026-12-11T07:11'), 'https://x');
  assert.equal(titles('Breakfast').length, 2);
});

test('the alarm rings once when a meal is late enough', async () => {
  assert.equal(await alarmDue(s, at('2026-12-11T07:10')), null);
  const it = await alarmDue(s, at('2026-12-11T07:16'));
  assert.equal(it.name, 'Breakfast');
  assert.equal(await alarmDue(s, at('2026-12-11T07:17')), null);
});

test('health warnings', async () => {
  const w0 = await warnings(at('2026-12-11T09:00'));
  assert.match(w0[0].text, /Weigh her/);
  await run('INSERT INTO health_logs (logged_on, weight_g) VALUES (?, ?)', ['2026-12-03', 950]);
  await run('INSERT INTO health_logs (logged_on, weight_g, stool) VALUES (?, ?, ?)', ['2026-12-10', 940, 'soft']);
  await run('INSERT INTO health_logs (logged_on, stool) VALUES (?, ?)', ['2026-12-11', 'runny']);
  const w = (await warnings(at('2026-12-11T09:00'))).map((x) => x.text).join(' | ');
  assert.match(w, /No weight gain since Dec 3/);
  assert.match(w, /two days running/);
});

test('vaccine estimates come from her birth date', async () => {
  const v = await q("SELECT * FROM milestones WHERE title = 'Vaccine (about 12 weeks)'");
  assert.equal(v[0].due_on, '2027-01-05');
  assert.equal(v[0].estimate, 1);
});

test('times are read in everyday formats', () => {
  assert.equal(parseTime('5:30 pm'), '17:30');
  assert.equal(parseTime('0800'), '08:00');
  assert.equal(parseTime('12am'), '00:00');
  assert.equal(parseTime('teatime'), null);
  assert.equal(parseTime('25:00'), null);
  assert.equal(span(18), '18 min');
  assert.equal(span(125), '2 h 5 min');
  assert.equal(span(3000), '2 days');
});
