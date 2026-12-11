import Shell from '@/components/Shell';
import TodayView from '@/components/TodayView';
import { requireUser } from '@/lib/session';
import { todayData } from '@/lib/todayData';
import { ageText } from '@/lib/kitten';
import { one } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Today' };

export default async function Today() {
  const { s, now } = await requireUser();
  const data = await todayData(s, now);
  const w = await one('SELECT weight_g FROM health_logs WHERE weight_g IS NOT NULL ORDER BY logged_on DESC LIMIT 1');
  return (
    <Shell active="today">
      <header className="head">
        <div>
          <div className="kicker">{now.toFormat('cccc, LLLL d')}</div>
          <h1>{s.kitten_name}</h1>
        </div>
        <div className="head-side">{ageText(s, now)}<br /><strong>{w ? `${Number(w.weight_g).toLocaleString('en-US')} g` : 'Not weighed yet'}</strong></div>
      </header>
      <TodayView initial={data} />
    </Shell>
  );
}
