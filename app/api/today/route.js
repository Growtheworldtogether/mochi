import { DateTime } from 'luxon';
import { fromPhone } from '@/lib/api';
import { todayData } from '@/lib/todayData';
import { heroFor, spanText } from '@/lib/hero';
import { ICONS } from '@/lib/icons';

export const dynamic = 'force-dynamic';

/** What the home screen widget shows: the same moment, words and colours as the Today screen. */
export async function GET(request) {
  const c = await fromPhone(request);
  if (c.error) return c.error;
  const d = await todayData(c.s, c.now);
  const hero = heroFor(d, c.now.hour);
  const open = d.items.filter((i) => !i.done);
  return Response.json({
    name: c.s.kitten_name,
    date: c.now.toISODate(),
    time: c.now.toFormat('h:mm a'),
    summary: d.summary,
    mood: d.mood,
    period: hero.period,
    title: hero.title,
    sub: hero.sub,
    kitten: `${c.origin}/widget/kitten-${d.mood}.png`,
    portion: d.portion,
    pending: open.slice(0, 6).map((i) => ({
      name: i.name, time: i.time, late: i.state === 'late', lateText: i.state === 'late' ? `${spanText(i.lateMin)} late` : null,
      icon: i.icon, bg: (ICONS[i.icon] || ICONS.star)[0], fg: (ICONS[i.icon] || ICONS.star)[1], meal: i.category === 'meal',
    })),
    tip: d.tip ? d.tip.tip || null : null,
    next: d.next ? { title: d.next.title, when: d.next.when } : null,
    url: `${c.origin}/`,
  });
}
