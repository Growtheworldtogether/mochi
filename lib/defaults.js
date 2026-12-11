// The starting care plan. Every task and time can be changed afterwards in Reminders and tasks.
import { run } from './db.js';
import { utc } from './time.js';

export async function seed(birth, now) {
  const created = utc(now);
  let sort = 0;
  const add = async (t, slots) => {
    const r = await run(
      'INSERT INTO tasks (title, detail, category, every_days, from_weeks, to_weeks, repeat_until_done, alarm, active, sort, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)',
      [t.title, t.detail ?? null, t.category, t.every_days ?? 1, t.from_weeks ?? null, t.to_weeks ?? null, t.repeat ? 1 : 0, t.alarm ? 1 : 0, sort++, created],
    );
    for (const [at, label] of slots) await run('INSERT INTO task_slots (task_id, at, label, created_at) VALUES (?, ?, ?, ?)', [r.id, at, label, created]);
  };
  const meal = { category: 'meal', detail: 'Kitten food, a small portion', repeat: true, alarm: true };

  // 8 to 12 weeks: four meals; 3 to 6 months: three; after that: two.
  await add({ ...meal, title: 'Meals (4 a day)', to_weeks: 12 }, [['07:00', 'Breakfast'], ['12:00', 'Lunch'], ['17:00', 'Dinner'], ['22:00', 'Night meal']]);
  await add({ ...meal, title: 'Meals (3 a day)', from_weeks: 12, to_weeks: 26 }, [['07:00', 'Breakfast'], ['13:00', 'Lunch'], ['19:00', 'Dinner']]);
  await add({ ...meal, title: 'Meals (2 a day)', from_weeks: 26 }, [['08:00', 'Breakfast'], ['19:00', 'Dinner']]);
  await add({ title: 'Scoop litter box', category: 'litter', repeat: true }, [['08:00', 'Scoop litter (morning)'], ['20:00', 'Scoop litter (evening)']]);
  await add({ title: 'Fresh water', category: 'water', detail: 'Empty, rinse and refill', repeat: true }, [['08:00', null]]);
  await add({ title: 'Brush coat, wipe eyes', category: 'grooming', detail: 'A few gentle minutes so she gets used to it' }, [['20:00', null]]);
  await add({ title: 'Play, 15 minutes', category: 'play' }, [['16:00', 'Play (afternoon)'], ['20:30', 'Play (evening)']]);
  await add({ title: 'Wash food and water bowls', category: 'care', every_days: 3 }, [['09:00', null]]);
  await add({ title: 'Weigh her', category: 'health', detail: 'Then add it in Health', every_days: 7 }, [['09:30', null]]);
  await add({ title: 'Deep clean litter box', category: 'litter', detail: 'All new litter, wash the box with warm water and mild soap', every_days: 7 }, [['10:00', null]]);
  await add({ title: 'Check nails', category: 'grooming', every_days: 14 }, [['10:30', null]]);

  const ms = (title, detail, due, estimate) => run('INSERT INTO milestones (title, detail, due_on, estimate, created_at) VALUES (?, ?, ?, ?, ?)', [title, detail, due, estimate ? 1 : 0, created]);
  await ms('Book her first vet visit', 'Check-up, vaccines and a deworming plan. Add the dates the vet gives you.', now.plus({ days: 3 }).toISODate(), false);
  if (birth) {
    await ms('Vaccine (about 12 weeks)', 'Your vet sets the real date', birth.plus({ weeks: 12 }).toISODate(), true);
    await ms('Vaccine (about 16 weeks)', 'Your vet sets the real date', birth.plus({ weeks: 16 }).toISODate(), true);
    await ms('Ask the vet about spaying', 'Usually around 4 to 6 months', birth.plus({ months: 4 }).toISODate(), true);
  }
}
