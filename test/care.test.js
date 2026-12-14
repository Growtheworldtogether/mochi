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

const TZ = 'Africa/Lagos';
const at = (s) => DateTime.fromISO(s, { zone: TZ });
const BIRTH = at('2026-10-13');
let sent;
let s;

beforeEach(async () => {
  useClient(createClient({ url: ':memory:' }));
  await putSettings({ kitten_name: 'Mochi', kitten_birth: '2026-10-13', timezone: TZ, came_home: '2026-12-10', api_token: 'tok-123', ntfy_topic: 'mochi-abc', quiet_on: '0' });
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
  assert.ok(['Breakfast', 'Lunch', 'Dinner', 'Last meal'].every((n) => now.includes(n)));
  const later = await names(BIRTH.plus({ weeks: 12 }).set({ hour: 6 }).toISO());
  assert.ok(!later.includes('Last meal'));
  assert.ok(['Breakfast', 'Lunch', 'Dinner'].every((n) => later.includes(n)));
});

test('week-one tasks follow the days since she came home', async () => {
  const day2 = await names('2026-12-11T06:00');
  assert.ok(day2.includes('Sit quietly with her'));
  assert.ok(day2.includes('Supervised sitting-room time'));
  const arrival = await names('2026-12-10T23:00');
  assert.ok(!arrival.includes('Supervised sitting-room time'));
  const day8 = await names('2026-12-17T06:00');
  assert.ok(!day8.includes('Sit quietly with her') && !day8.includes('Supervised sitting-room time'));
  assert.ok(day8.includes('Breakfast'));
});

test('breakfast is at 8', async () => {
  const b = await find('2026-12-11T06:00', 'Breakfast');
  assert.equal(b.dueAt.toFormat('HH:mm'), '08:00');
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
  const b = await find('2026-12-11T08:20', 'Breakfast');
  assert.equal(b.state, 'late');
  assert.equal(b.lateMin, 20);
  const slot = await slotById(b.slotId);
  assert.equal(await toggle(slot, at('2026-12-11T08:21')), true);
  assert.equal(summary(await items(s, at('2026-12-11T08:22'))).done, 1);
  assert.equal(await toggle(slot, at('2026-12-11T08:23')), false);
  assert.equal(summary(await items(s, at('2026-12-11T08:24'))).done, 0);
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
  await runReminders(s, at('2026-12-11T08:00'), 'https://mochi.example');
  const first = titles('Breakfast')[0];
  assert.ok(first);
  assert.equal(first.topic, 'mochi-abc');
  assert.equal(first.priority, 4);
  const b = await find('2026-12-11T08:00', 'Breakfast');
  assert.equal(first.actions[0].url, `https://mochi.example/api/done/${b.slotId}/2026-12-11`);
  assert.equal(first.actions[0].headers.Authorization, 'Bearer tok-123');

  await runReminders(s, at('2026-12-11T08:03'), 'https://mochi.example');
  assert.equal(titles('Breakfast').length, 1);
  await runReminders(s, at('2026-12-11T08:05'), 'https://mochi.example');
  assert.equal(titles('Breakfast').length, 2);
  const second = titles('Breakfast')[1];
  assert.equal(second.priority, 5);
  assert.match(second.message, /Still not done, 5 min late\. Reminder 2/);

  await markDone(await slotById(b.slotId), at('2026-12-11T08:06'));
  await runReminders(s, at('2026-12-11T08:30'), 'https://mochi.example');
  assert.equal(titles('Breakfast').length, 2);
});

test('one-reminder tasks are not repeated', async () => {
  await runReminders(s, at('2026-12-11T17:30'), 'https://x');
  await runReminders(s, at('2026-12-11T18:00'), 'https://x');
  assert.equal(titles('Brush coat, wipe eyes').length, 1);
});

test('quiet hours hold back everything but alarm tasks', async () => {
  await putSettings({ quiet_on: '1', quiet_start: '19:00', quiet_end: '23:30' });
  s = await getSettings();
  await runReminders(s, at('2026-12-11T22:15'), 'https://x');
  assert.equal(titles('Last meal').length, 1);
  assert.equal(titles('Scoop litter (bedtime)').length, 0);
});

test('quiet hours across midnight', async () => {
  await putSettings({ quiet_on: '1', quiet_start: '23:00', quiet_end: '06:30' });
  s = await getSettings();
  const { quiet } = await import('../lib/reminders.js');
  assert.equal(quiet(at('2026-12-11T23:30'), s), true);
  assert.equal(quiet(at('2026-12-11T03:00'), s), true);
  assert.equal(quiet(at('2026-12-11T08:00'), s), false);
});

test('snooze holds alerts back for 10 minutes', async () => {
  await runReminders(s, at('2026-12-11T08:00'), 'https://x');
  const b = await find('2026-12-11T08:01', 'Breakfast');
  await snooze(await slotById(b.slotId), 10, at('2026-12-11T08:01'));
  await runReminders(s, at('2026-12-11T08:08'), 'https://x');
  assert.equal(titles('Breakfast').length, 1);
  await runReminders(s, at('2026-12-11T08:11'), 'https://x');
  assert.equal(titles('Breakfast').length, 2);
});

test('the alarm rings once when a meal is late enough', async () => {
  assert.equal(await alarmDue(s, at('2026-12-11T08:10')), null);
  const it = await alarmDue(s, at('2026-12-11T08:16'));
  assert.equal(it.name, 'Breakfast');
  assert.equal(await alarmDue(s, at('2026-12-11T08:17')), null);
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

test('suggestions follow the rules and can be dismissed for the day', async () => {
  const { suggestions } = await import('../lib/suggest.js');
  const { allTasks } = await import('../lib/tasks.js');
  const now = at('2026-12-11T20:30');
  const list = await items(s, now);
  let out = await suggestions(s, now, list, await allTasks());
  const ids = out.map((x) => x.id);
  assert.ok(ids.includes('evening-play'));
  assert.ok(ids.includes('first-days'));
  assert.ok(ids.includes('weigh-first'));
  assert.equal(out[0].id, 'evening-play'); // actions before info
  assert.match(out.find((x) => x.id === 'first-days').text, /^Day 2 home/);

  await putSettings({ dismissed: JSON.stringify({ date: '2026-12-11', ids: ['evening-play'] }) });
  s = await getSettings();
  out = await suggestions(s, now, list, await allTasks());
  assert.ok(!out.some((x) => x.id === 'evening-play'));

  await run('INSERT INTO health_logs (logged_on, stool) VALUES (?, ?)', ['2026-12-11', 'soft']);
  out = await suggestions(s, now, list, await allTasks());
  assert.ok(out.some((x) => x.id === 'soft-once'));
  await run('INSERT INTO health_logs (logged_on, weight_g) VALUES (?, ?)', ['2026-12-04', 900]);
  await run("UPDATE health_logs SET weight_g = 940 WHERE logged_on = '2026-12-11'");
  out = await suggestions(s, now, list, await allTasks());
  assert.match(out.find((x) => x.id === 'slow-gain').text, /gained 40 g in 7 days/);
});

test('deep clean waits a week and nails two weeks after setup', async () => {
  const day1 = await names('2026-12-11T06:00');
  assert.ok(day1.includes('Weigh her') && day1.includes('Wash food and water bowls'));
  assert.ok(!day1.includes('Deep clean litter box') && !day1.includes('Check nails'));
  assert.ok((await names('2026-12-17T06:00')).includes('Deep clean litter box'));
  assert.ok(!(await names('2026-12-17T06:00')).includes('Check nails'));
  assert.ok((await names('2026-12-24T06:00')).includes('Check nails'));
});

test('portions: daily calories, grams per meal, pouches', async () => {
  const { dailyKcal, portionPlan, mealText } = await import('../lib/food.js');
  assert.equal(dailyKcal(900, 8), 162);
  assert.equal(dailyKcal(2000, 20), Math.round(70 * Math.pow(2, 0.75) * 2));
  let plan = await portionPlan(s, at('2026-12-11T09:00'), 4);
  assert.equal(plan.why, 'weight');
  await run('INSERT INTO health_logs (logged_on, weight_g) VALUES (?, ?)', ['2026-12-11', 900]);
  plan = await portionPlan(s, at('2026-12-11T09:00'), 4);
  assert.equal(plan.why, 'food');
  await run("INSERT INTO foods (name, kind, kcal_per_100g, share, unit_g, created_at) VALUES ('Pouch', 'wet', 90, 70, 85, 'x')");
  await run("INSERT INTO foods (name, kind, kcal_per_100g, share, created_at) VALUES ('Dry', 'dry', 400, 30, 'x')");
  plan = await portionPlan(s, at('2026-12-11T09:00'), 4);
  assert.equal(plan.kcal, 162);
  const wet = plan.foods[0];
  assert.equal(wet.gPerDay, Math.round((162 * 0.7) / 90 * 100)); // 126 g
  assert.equal(wet.gPerMeal, Math.round(wet.gPerDay / 4 * 1) === wet.gPerMeal ? wet.gPerMeal : -1);
  assert.equal(wet.unitsPerDay, 1.5);
  assert.equal(plan.foods[1].gPerDay, 12);
  assert.match(mealText(plan), /^32 g wet \+ 3 g dry$/);
});

test('reading labels', async () => {
  const { parseLabel, parseChart } = await import('../lib/label.js');
  assert.equal(parseLabel('Metabolisable energy: 3,850 kcal/kg').kcalPer100g, 385);
  assert.equal(parseLabel('Calorie content (ME): 3800 kcal ME/kg, 412 kcal/cup').kcalPer100g, 380);
  assert.equal(parseLabel('Energy 95 kcal/100g').kcalPer100g, 95);
  assert.equal(parseLabel('Energie 400 kJ/100 g').kcalPer100g, 95.6);
  const pouch = parseLabel('NET WT 3 OZ (85g) ... 72 kcal per pouch');
  assert.equal(pouch.unitG, 85);
  assert.equal(pouch.kcalPer100g, 84.7);
  assert.equal(parseLabel('Chicken in gravy').kcalPer100g, null);
  assert.deepEqual(parseChart('Kitten weight 0.5 - 1 kg 40 - 60 g per day\n1 - 2 kg 60 - 90 g', 900).gPerDay, 50);
  assert.equal(parseChart('nothing here', 900), null);
});

test('supplies: days left and warnings at 5 then 2 days', async () => {
  const { daysLeft, warnLevel } = await import('../lib/supplies.js');
  const bag = { kind: 'food', size_g: 1500, opened_on: '2026-12-01' };
  assert.equal(daysLeft(bag, '2026-12-11', 100), 5);
  assert.equal(warnLevel(bag, 5), 5);
  assert.equal(warnLevel({ ...bag, warned_level: 5 }, 5), null);
  assert.equal(warnLevel({ ...bag, warned_level: 5 }, 2), 2);
  const pouches = { kind: 'food', item_g: 85, items: 12, opened_on: '2026-12-08' };
  assert.equal(daysLeft(pouches, '2026-12-11', 126), 5);
  const litter = { kind: 'litter', guess_days: 21, opened_on: '2026-12-01' };
  assert.equal(daysLeft(litter, '2026-12-11'), 11);
  assert.equal(daysLeft({ ...litter, last_lasted_days: 14 }, '2026-12-11'), 4);
  assert.equal(daysLeft({ kind: 'food', size_g: 100 }, '2026-12-11', 10), null);
});

test('weekly tips change with age', async () => {
  const { tipsFor, tipOfTheWeek } = await import('../lib/tips.js');
  assert.ok(tipsFor(8).some((t) => t.id === 'handle'));
  assert.ok(!tipsFor(20).some((t) => t.id === 'handle'));
  assert.ok(tipsFor(20).some((t) => t.id === 'teething'));
  assert.ok(tipOfTheWeek(8));
});

test('task icons fit the task', async () => {
  const { iconFor } = await import('../lib/icons.js');
  const list = await items(s, at('2026-12-11T06:00'));
  const icon = (n) => list.find((i) => i.name === n).icon;
  assert.equal(icon('Breakfast'), 'bowl');
  assert.equal(icon("Clear last night's food"), 'bin');
  assert.equal(icon('Scoop litter (morning)'), 'scoop');
  assert.equal(icon('Fresh water'), 'water');
  assert.equal(icon('Sit quietly with her'), 'heart');
  assert.equal(icon('Supervised sitting-room time'), 'sofa');
  assert.equal(icon('Weigh her'), 'scale');
  assert.equal(icon('Wash food and water bowls'), 'wash');
  assert.equal(icon('Brush coat, wipe eyes'), 'comb');
  assert.equal(icon('Top up dry kibble for the night'), 'bag');
  assert.equal(iconFor({ title: 'Deworming', category: 'health' }), 'pill');
  assert.equal(iconFor({ title: 'Anything', category: 'care', icon: 'star' }), 'star');
});

import { tickWeigh, block, forClient } from '../lib/today.js';
import { weeklyGain, goodWeight, saveLog } from '../lib/health.js';
import { followUps, planVaccines } from '../lib/vaccines.js';
import { heroFor } from '../lib/hero.js';

test('saving a weight ticks off Weigh her, and only that', async () => {
  const when = at('2026-12-11T10:00');
  assert.equal((await items(s, when)).find((i) => i.name === 'Weigh her').done, false);
  assert.ok(forClient(await items(s, when)).find((i) => i.name === 'Weigh her').weigh);
  await saveLog('2026-12-11', { weight: 950 });
  assert.equal(await tickWeigh(s, when, 'Me'), 1);
  const after = await items(s, when);
  assert.equal(after.find((i) => i.name === 'Weigh her').done, true);
  assert.equal(after.filter((i) => i.done).length, 1);
  assert.equal(await tickWeigh(s, when, 'Me'), 0);
  assert.equal((await q('SELECT weight_g FROM health_logs'))[0].weight_g, 950);
});

test('weights in kilograms are refused', () => {
  assert.ok(goodWeight(950));
  assert.ok(!goodWeight(0.95));
  assert.ok(!goodWeight(1.2));
});

test('weekly gain uses a week back when there is one', () => {
  const w = [{ logged_on: '2026-12-01', weight_g: 800 }, { logged_on: '2026-12-08', weight_g: 900 }, { logged_on: '2026-12-11', weight_g: 940 }];
  assert.deepEqual(weeklyGain(w), { perWeek: 98, since: '2026-12-01', days: 10 });
  assert.equal(weeklyGain(w.slice(0, 1)), null);
  assert.equal(weeklyGain([w[1], w[2]]).perWeek, 93);
});

test('parts of the day include Afternoon, and late wording reads well', () => {
  assert.deepEqual([8, 11, 12, 16, 17, 20].map(block), ['Morning', 'Morning', 'Afternoon', 'Afternoon', 'Evening', 'Bedtime']);
  const h = heroFor({ summary: { done: 1, total: 4 }, mood: 'hungry', items: [{ name: 'Wash bowls', done: false, state: 'late', lateMin: 30 }] }, 10);
  assert.equal(h.title, 'Overdue: Wash bowls');
});

test('vaccine dates follow the vet gap until 16 weeks', async () => {
  assert.deepEqual(followUps('2026-12-15', 3, BIRTH), ['2027-01-05', '2027-01-26', '2027-02-16']);
  assert.deepEqual(followUps('2026-12-15', 4, BIRTH), ['2027-01-12', '2027-02-09']);
  assert.deepEqual(followUps('2027-02-10', 3, BIRTH), []);
  await run("INSERT INTO records (kind, title, given_on, created_at) VALUES ('vaccine', 'Vaccine', '2026-12-15', 'x')");
  await planVaccines(s, '2026-12-15', 3);
  const v = await q("SELECT title, due_on, estimate FROM milestones WHERE title LIKE 'Vaccine%' ORDER BY due_on");
  assert.deepEqual(v.map((m) => [m.title, m.due_on, m.estimate]), [['Vaccine, dose 2', '2027-01-05', 0], ['Vaccine, dose 3', '2027-01-26', 0], ['Vaccine, dose 4', '2027-02-16', 0]]);
});
