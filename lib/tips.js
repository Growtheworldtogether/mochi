// Weekly tips by age. Short, practical, and each can become a task with one tap.
export const TIPS = [
  { id: 'handle', from: 8, to: 14, title: 'Gentle handling, every day', text: 'Touch her paws, ears and mouth for a few seconds while she is calm, then give a treat or play. It makes nail trims and vet visits easy later.', task: { title: 'Handle paws, ears and mouth', at: '18:30', icon: 'paw' } },
  { id: 'carrier', from: 8, to: 14, title: 'Make the carrier a bed', text: 'Leave the carrier open with a soft blanket and a treat inside, so she learns it is a safe place before her first vet trip.', task: { title: 'Treat in the carrier', at: '19:00', icon: 'carrier' } },
  { id: 'sounds', from: 8, to: 14, title: 'New sounds and calm visitors', text: 'Up to about 14 weeks she learns what is normal. Let her hear the vacuum or TV from a distance, and meet calm visitors who let her come to them.', task: null },
  { id: 'brush', from: 10, to: 16, title: 'Short brushing sessions', text: 'Her long coat needs it later. One or two minutes now, with a soft brush and a treat after, builds the habit.', task: null },
  { id: 'teeth', from: 12, to: 18, title: 'Start a tooth routine', text: 'Rub her teeth gently with a finger and cat toothpaste (never human toothpaste). Ask your vet about it at her vaccine visit.', task: { title: 'Teeth: finger and cat toothpaste', at: '20:45', icon: 'tooth' } },
  { id: 'window', from: 13, to: 15, title: 'Her socialising window is closing', text: 'This is the last stretch where new people, sounds and handling shape her for life. Keep the daily handling going.', task: null },
  { id: 'teething', from: 16, to: 26, title: 'Teething', text: 'Adult teeth come in around 3 to 6 months. She may chew more: give soft chew toys and redirect her from cables and hands.', task: null },
  { id: 'spay', from: 18, to: 26, title: 'Plan her spay', text: 'Most vets spay around 4 to 6 months. Ask about timing, and what to expect for recovery.', task: null },
  { id: 'scratch', from: 8, to: 30, title: 'Scratching posts', text: 'Put a tall, sturdy post next to where she sleeps and praise her when she uses it. Kittens scratch most just after waking.', task: null },
  { id: 'adult', from: 26, to: 60, title: 'Moving towards adult routine', text: 'Two meals a day from around 6 months. Keep weighing her monthly, and keep up play: indoor cats need it every day.', task: null },
];

export function tipsFor(weeks) {
  return TIPS.filter((t) => weeks >= t.from && weeks < t.to);
}

/** One tip to show this week, changing each week. */
export function tipOfTheWeek(weeks) {
  const list = tipsFor(weeks);
  return list.length ? list[weeks % list.length] : null;
}
