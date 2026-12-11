'use client';
// The Today list. One tap ticks a task off (or undoes it) without reloading, and the kitten reacts.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Kitten from './Kitten';

function spanText(m) {
  if (m >= 1440) { const d = Math.floor(m / 1440); return `${d} ${d === 1 ? 'day' : 'days'}`; }
  if (m >= 60) { const h = Math.floor(m / 60); const r = m % 60; return `${h} h${r ? ` ${r} min` : ''}`; }
  return `${Math.max(1, m)} min`;
}

export default function TodayView({ initial }) {
  const [data, setData] = useState(initial);
  const [busy, setBusy] = useState(null);
  const [hop, setHop] = useState(false);
  const loadedAt = useRef(Date.now());

  async function refresh() {
    const r = await fetch('/api/tick', { cache: 'no-store' });
    if (r.ok) { setData(await r.json()); loadedAt.current = Date.now(); }
  }

  // Coming back to the app later: show the list as it is now.
  useEffect(() => {
    const onShow = () => { if (document.visibilityState === 'visible' && Date.now() - loadedAt.current > 60000) refresh(); };
    document.addEventListener('visibilitychange', onShow);
    const t = setInterval(() => { if (document.visibilityState === 'visible' && Date.now() - loadedAt.current > 60000) refresh(); }, 30000);
    return () => { document.removeEventListener('visibilitychange', onShow); clearInterval(t); };
  }, []);

  async function tick(slotId) {
    setBusy(slotId);
    try {
      const r = await fetch(`/api/tick/${slotId}`, { method: 'POST' });
      if (r.status === 401) { location.href = '/login'; return; }
      const next = await r.json();
      setData(next);
      loadedAt.current = Date.now();
      if (next.justDone) { setHop(false); requestAnimationFrame(() => setHop(true)); setTimeout(() => setHop(false), 1100); }
    } finally {
      setBusy(null);
    }
  }

  async function dismiss(id) {
    const r = await fetch('/api/tip', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
    if (r.ok) setData(await r.json());
  }

  const { items, summary, mood, next, tip } = data;
  const now = items.filter((i) => !i.done && (i.state === 'late' || i.state === 'now'));
  const later = items.filter((i) => !i.done && i.state === 'later');
  const done = items.filter((i) => i.done);
  const pct = summary.total ? Math.round((summary.done / summary.total) * 100) : 0;

  const blocks = ['Morning', 'Midday', 'Evening', 'Bedtime'].map((b) => [b, later.filter((i) => i.block === b)]).filter(([, l]) => l.length);

  return (
    <>
      {tip ? (
        <section className={`tip tip-${tip.level}`} role={tip.level === 'alert' ? 'alert' : undefined}>
          <span className="tip-text">{tip.text}</span>
          <button type="button" className="tip-x" onClick={() => dismiss(tip.id)} aria-label="Dismiss for today">
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg>
          </button>
        </section>
      ) : null}
      <section className="hero card">
        <div className="hero-cat">
          <Kitten mood={mood} hop={hop} />
          {mood === 'hungry' ? <div className="bubble">Meow!</div> : null}
        </div>
        <div className="hero-text">
          <div className="progress-line"><strong>{summary.done} of {summary.total} done</strong>{summary.late ? <span className="late-count">{summary.late} late</span> : null}</div>
          <div className="bar" role="progressbar" aria-label="Done today" aria-valuemin={0} aria-valuemax={summary.total} aria-valuenow={summary.done}><i style={{ width: `${pct}%` }} /></div>
          {next ? (
            <Link className="next" href="/dates">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>
              <span>Next: <strong>{next.title}</strong>{next.when ? ` · ${next.when}` : ''}</span>
            </Link>
          ) : null}
        </div>
      </section>

      <div data-list>
        {now.length ? (
          <section className="group">
            <h2 className="label label-hot">Now</h2>
            {now.map((i) => (
              <button key={i.key} type="button" disabled={busy === i.slotId} onClick={() => tick(i.slotId)}
                className={`task ${i.state === 'late' ? 'task-late' : 'task-now'}${busy === i.slotId ? ' ticking' : ''}`}>
                <span className="ring" aria-hidden="true" />
                <span className="task-text">
                  <span className="task-name">{i.name}</span>
                  <span className="task-sub">{i.detail ? `${i.detail} · ` : ''}{i.state === 'late' ? 'was due' : 'due'} {i.day ?? i.time}</span>
                </span>
                {i.state === 'late' ? <span className="late-tag">{spanText(i.lateMin)} late</span> : null}
                <span className="sr-only">Mark done</span>
              </button>
            ))}
          </section>
        ) : null}

        {blocks.length ? (
          <section className="group">
            <h2 className="label">Later today</h2>
            {blocks.map(([b, list]) => (
              <div key={b} className="block">
                <h3 className="sublabel">{b}</h3>
                <div className="list">
                  {list.map((i) => (
                    <button key={i.key} type="button" className={`row${busy === i.slotId ? ' ticking' : ''}`} disabled={busy === i.slotId} onClick={() => tick(i.slotId)}>
                      <span className="ring ring-sm" aria-hidden="true" />
                      <span className="row-name">{i.name}</span>
                      <span className="row-time">{i.time}</span>
                      <span className="sr-only">Mark done</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </section>
        ) : null}

        {!items.length ? <p className="empty">Nothing planned for today. Add tasks in Settings, Reminders and tasks.</p>
          : !now.length && !later.length ? <p className="empty">All done for today. She&apos;s in good hands.</p> : null}

        {done.length ? (
          <section className="group">
            <h2 className="label">Done · {done.length}</h2>
            <div className="chips">
              {done.map((i) => (
                <button key={i.key} type="button" className="chip" title="Tap to undo" onClick={() => tick(i.slotId)}>
                  <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="M5 12l5 5 9-10" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  {i.name}<span className="sr-only">, done at {i.doneAt}. Tap to undo.</span>
                </button>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </>
  );
}
