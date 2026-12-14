// The words and colours of the big card for this moment. Shared by the Today screen and the home screen widget.
export function spanText(m) {
  if (m >= 1440) { const d = Math.floor(m / 1440); return `${d} ${d === 1 ? 'day' : 'days'}`; }
  if (m >= 60) { const h = Math.floor(m / 60); const r = m % 60; return `${h} h${r ? ` ${r} min` : ''}`; }
  return `${Math.max(1, m)} min`;
}

/** items: as from forClient (name, done, state, lateMin, time). Returns { period, title, sub }. */
export function heroFor({ summary, mood, items }, hour) {
  const late = items.find((i) => !i.done && i.state === 'late');
  const counts = `${summary.done} of ${summary.total} done`;
  if (mood === 'hungry' && late) {
    const meal = /meal|breakfast|lunch|dinner/i.test(late.name);
    return { period: 'late', title: meal ? `She's waiting for ${late.name.toLowerCase()}` : `Overdue: ${late.name}`, sub: `${spanText(late.lateMin)} late. ${counts} today.` };
  }
  const night = hour >= 21 || hour < 6;
  if (mood === 'sleepy') return { period: night ? 'night' : 'day', title: 'All done for today', sub: `${summary.done} of ${summary.total}. She's fed, clean and happy.${night ? ' Goodnight!' : ''}` };
  const next = items.find((i) => !i.done);
  const nextText = next ? `Next: ${next.name.toLowerCase()} at ${next.time}.` : '';
  if (night && hour < 6) return { period: 'night', title: 'Sleep tight', sub: `${nextText} Quiet hours are on, but meals still ring.`.trim() };
  if (night) return { period: 'night', title: 'Almost bedtime', sub: `${counts}. ${nextText}` };
  if (hour < 12) return { period: 'morning', title: 'Good morning!', sub: `${counts}. ${nextText}` };
  return { period: 'day', title: hour < 17 ? 'Good afternoon' : 'Good evening', sub: `${counts}. ${nextText}` };
}
