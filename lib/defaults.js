// The starting care plan. Every task and time can be changed afterwards in Reminders and tasks.
import { run } from './db.js';
import { utc } from './time.js';

export async function seed(birth, now) {
  const created = utc(now);
  let sort = 0;
  const add = async (t, slots) => {
    const r = await run(
      'INSERT INTO tasks (title, detail, category, every_days, from_weeks, to_weeks, from_days, to_days, start_after, repeat_until_done, alarm, active, sort, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)',
      [t.title, t.detail ?? null, t.category, t.every_days ?? 1, t.from_weeks ?? null, t.to_weeks ?? null, t.from_days ?? null, t.to_days ?? null, t.start_after ?? null, t.repeat ? 1 : 0, t.alarm ? 1 : 0, sort++, created],
    );
    for (const [at, label] of slots) await run('INSERT INTO task_slots (task_id, at, label, created_at) VALUES (?, ?, ?, ?)', [r.id, at, label, created]);
  };
  const meal = { category: 'meal', detail: 'Kitten food, a small portion', repeat: true, alarm: true };

  // 8 to 12 weeks: four meals; 3 to 6 months: three; after that: two. Breakfast at 8, the last meal right after evening play.
  await add({ ...meal, title: 'Meals (4 a day)', to_weeks: 12 }, [['08:00', 'Breakfast'], ['12:00', 'Lunch'], ['17:00', 'Dinner'], ['21:30', 'Last meal']]);
  await add({ ...meal, title: 'Meals (3 a day)', from_weeks: 12, to_weeks: 26 }, [['08:00', 'Breakfast'], ['13:00', 'Lunch'], ['19:00', 'Dinner']]);
  await add({ ...meal, title: 'Meals (2 a day)', from_weeks: 26 }, [['08:00', 'Breakfast'], ['19:00', 'Dinner']]);
  await add({ title: 'Clear last night\'s food', category: 'care', detail: 'Throw away leftover wet food and wash the bowl', repeat: true }, [['08:00', null]]);
  await add({ title: 'Scoop litter box', category: 'litter', repeat: true }, [['08:00', 'Scoop litter (morning)'], ['22:15', 'Scoop litter (bedtime)']]);
  await add({ title: 'Fresh water', category: 'water', detail: 'Empty, rinse and refill, or check the fountain', repeat: true }, [['08:00', null]]);
  await add({ title: 'Sit quietly with her', category: 'play', detail: '10 to 15 minutes while she wakes up', to_days: 7 }, [['08:30', null]]);
  await add({ title: 'Supervised sitting-room time', category: 'play', detail: '20 to 30 minutes. Bring her back if she sniffs corners', from_days: 1, to_days: 7 }, [['11:00', null]]);
  await add({ title: 'Brush coat, wipe eyes', category: 'grooming', detail: '2 gentle minutes after dinner, while she is calm' }, [['17:30', null]]);
  await add({ title: 'Play, 15 minutes', category: 'play', detail: 'Wand toy or string, never bare hands' }, [['16:00', 'Play (afternoon)'], ['21:00', 'Play before last meal']]);
  await add({ title: 'Top up dry kibble for the night', category: 'care', detail: 'A small portion she can nibble overnight', repeat: true, to_weeks: 26 }, [['22:15', null]]);
  await add({ title: 'Wash food and water bowls', category: 'care', every_days: 3 }, [['09:00', null]]);
  await add({ title: 'Weigh her', category: 'health', detail: 'Then add it in Health', every_days: 7 }, [['09:30', null]]);
  await add({ title: 'Deep clean litter box', category: 'litter', detail: 'All new litter, wash the box with warm water and mild soap', every_days: 7, start_after: 6 }, [['10:00', null]]);
  await add({ title: 'Check nails', category: 'grooming', every_days: 14, start_after: 13 }, [['10:30', null]]);

  const ms = (title, detail, due, estimate) => run('INSERT INTO milestones (title, detail, due_on, estimate, created_at) VALUES (?, ?, ?, ?, ?)', [title, detail, due, estimate ? 1 : 0, created]);
  await ms('Book her first vet visit', 'Check-up, vaccines and a deworming plan. Add the dates the vet gives you.', now.plus({ days: 3 }).toISODate(), false);
  if (birth) {
    await ms('Vaccine (about 12 weeks)', 'Your vet sets the real date', birth.plus({ weeks: 12 }).toISODate(), true);
    await ms('Vaccine (about 16 weeks)', 'Your vet sets the real date', birth.plus({ weeks: 16 }).toISODate(), true);
    await ms('Ask the vet about spaying', 'Usually around 4 to 6 months', birth.plus({ months: 4 }).toISODate(), true);
  }
}
