import { DateTime } from 'luxon';
import Shell from '@/components/Shell';
import Confirm from '@/components/Confirm';
import DiaryAdd from '@/components/DiaryAdd';
import { requireUser } from '@/lib/session';
import { isNight } from '@/lib/night';
import { q } from '@/lib/db';
import { deletePhoto, toggleFirst } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Diary' };
const d = (iso) => DateTime.fromISO(iso).toFormat('LLL d');

export default async function Diary({ searchParams }) {
  const sp = await searchParams;
  const { s, now } = await requireUser();
  const photos = await q("SELECT id, taken_on, caption, first FROM photos WHERE purpose = 'diary' ORDER BY taken_on DESC, id DESC LIMIT 120");
  const firsts = photos.filter((p) => p.first).sort((a, b) => a.taken_on.localeCompare(b.taken_on));

  return (
    <Shell active="diary" ok={sp.ok} error={sp.error} night={isNight(now)}>
      <header>
        <div className="kicker">{s.kitten_name}&apos;s photos</div>
        <h1 style={{ fontSize: 30, fontWeight: 800 }}>Diary</h1>
      </header>
      <DiaryAdd today={now.toISODate()} />

      {firsts.length ? (
        <section className="group">
          <h2 className="label">Her firsts</h2>
          <ol className="firsts">
            {firsts.map((p) => (
              <li key={p.id}>
                <img src={`/photo/${p.id}`} alt="" loading="lazy" />
                <div><strong>{p.caption || 'A first'}</strong><span>{d(p.taken_on)}</span></div>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <section className="group">
        <h2 className="label">All photos</h2>
        {photos.length ? (
          <div className="grid-photos">
            {photos.map((p) => (
              <details key={p.id} className="gp">
                <summary><img src={`/photo/${p.id}`} alt={p.caption || `Photo from ${d(p.taken_on)}`} loading="lazy" /><span>{d(p.taken_on)}{p.first ? ' ★' : ''}</span></summary>
                <div className="gp-menu">
                  {p.caption ? <p className="small" style={{ margin: 0 }}>{p.caption}</p> : null}
                  <a className="btn btn-sm" href={`/photo/${p.id}`} target="_blank">Open</a>
                  <form action={toggleFirst}><input type="hidden" name="id" value={p.id} /><button className="btn btn-sm" type="submit">{p.first ? 'Not a first' : 'Mark as a first'}</button></form>
                  <Confirm action={deletePhoto} message="Delete this photo?" fields={{ id: p.id }} className="link-btn">Delete</Confirm>
                </div>
              </details>
            ))}
          </div>
        ) : <p className="empty">No photos yet. One a day makes a lovely record of how fast she grows.</p>}
      </section>
    </Shell>
  );
}
