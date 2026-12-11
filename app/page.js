import Link from 'next/link';
import Shell from '@/components/Shell';
import TodayView from '@/components/TodayView';
import { requireUser } from '@/lib/session';
import { todayData } from '@/lib/todayData';
import { ageText, daysHome } from '@/lib/kitten';
import { isNight } from '@/lib/night';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Today' };

export default async function Today() {
  const { s, now } = await requireUser();
  const data = await todayData(s, now);
  const d = daysHome(s, now);
  return (
    <Shell active="today" night={isNight(now)}>
      <header className="head">
        <Link href="/settings#photo" className="avatar" aria-label={s.photo_id ? `${s.kitten_name}'s photo` : 'Add her photo'}>
          {s.photo_id ? <img src={`/photo/${s.photo_id}`} alt="" width="52" height="52" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            : <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="3" y="6" width="18" height="14" rx="3" /><circle cx="12" cy="13" r="3.5" /><path d="M8 6l1.5-2.5h5L16 6" /></svg>}
        </Link>
        <div className="head-main">
          <div className="kicker">{now.toFormat('cccc, LLLL d')}</div>
          <h1>{s.kitten_name}</h1>
        </div>
        <div className="head-side">{ageText(s, now)}<br /><strong>{s.came_home && d < 100 ? `Day ${d + 1} home` : ''}</strong></div>
      </header>
      <TodayView initial={data} hour={now.hour} />
    </Shell>
  );
}
