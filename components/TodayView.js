'use client';
// The Today screen below the header. One tap ticks a task off (or undoes it) without reloading, and the kitten reacts.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Kitten from './Kitten';
import Icon from './Icon';
import { heroFor as heroWords, spanText } from '@/lib/hero';

function Sun() {
  return (
    <svg className="hero-deco" width="150" height="150" viewBox="0 0 150 150" style={{ right: -40, top: -50 }} aria-hidden="true">
      <circle cx="75" cy="75" r="40" fill="#FFD9A8" /><circle cx="75" cy="75" r="62" fill="none" stroke="#FFD9A8" strokeWidth="8" strokeDasharray="4 14" strokeLinecap="round" />
    </svg>
  );
}
function Night() {
  const stars = [[20, 20, 1.6], [70, 40, 1.2], [130, 18, 1.8], [175, 55, 1.1], [210, 25, 1.5], [250, 60, 1.2], [110, 70, 1], [40, 75, 1.3], [300, 70, 1.2]];
  return (
    <>
      <svg className="hero-deco" width="358" height="170" viewBox="0 0 358 170" style={{ left: 0, top: 0 }} aria-hidden="true">
        {stars.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#fff" opacity={0.5 + (i % 3) * 0.2} />)}
      </svg>
      <svg className="hero-deco" width="26" height="26" viewBox="0 0 26 26" style={{ right: 12, top: 10 }} aria-hidden="true"><path d="M12 2a12 12 0 1 0 12 15A10 10 0 1 1 12 2z" fill="#F2D27A" /></svg>
    </>
  );
}
function Glow() {
  return <svg className="hero-deco" width="160" height="160" viewBox="0 0 160 160" style={{ right: -50, bottom: -60 }} aria-hidden="true"><circle cx="80" cy="80" r="70" fill="#FFC9A0" opacity=".55" /></svg>;
}

const DECO = { morning: () => <Sun />, late: () => <Glow />, night: () => <Night />, day: () => null };
const CLS = { morning: 'hero-morning', late: 'hero-late', night: 'hero-night', day: 'hero-day' };

export default function TodayView({ initial, hour }) {
  const [data, setData] = useState(initial);
  const [busy, setBusy] = useState(null);
  const [hop, setHop] = useState(false);
  const [weighing, setWeighing] = useState(null);
  const [grams, setGrams] = useState('');
  const [weighErr, setWeighErr] = useState('');
  const loadedAt = useRef(Date.now());

  async function refresh() {
    const r = await fetch('/api/tick', { cache: 'no-store' });
    if (r.ok) { setData(await r.json()); loadedAt.current = Date.now(); }
  }

  // Coming back to the app later: show the list as it is now.
  useEffect(() => {
    const stale = () => document.visibilityState === 'visible' && Date.now() - loadedAt.current > 60000;
    const onShow = () => { if (stale()) location.reload(); };
    document.addEventListener('visibilitychange', onShow);
    const t = setInterval(() => { if (stale()) refresh(); }, 30000);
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

  // Weigh her: tapping the task asks for the weight, saves it to Health and ticks the task off in one go.
  const press = (i) => (i.weigh && !i.done ? (setWeighing(i), setGrams(''), setWeighErr('')) : tick(i.slotId));

  async function saveWeight(e) {
    e.preventDefault();
    const g = Number(grams);
    if (!Number.isInteger(g) || g < 50 || g > 15000) { setWeighErr(g > 0 && g < 50 ? 'That looks like kilograms. Enter grams, e.g. 950.' : 'Enter her weight in whole grams, e.g. 950.'); return; }
    setBusy(weighing.slotId);
    try {
      const r = await fetch('/api/weight', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ grams: g }) });
      if (r.status === 401) { location.href = '/login'; return; }
      const next = await r.json();
      if (!r.ok) { setWeighErr(next.error || 'Could not save. Try again.'); return; }
      setData(next); loadedAt.current = Date.now(); setWeighing(null);
      setHop(false); requestAnimationFrame(() => setHop(true)); setTimeout(() => setHop(false), 1100);
    } finally {
      setBusy(null);
    }
  }

  async function dismiss(id) {
    const r = await fetch('/api/tip', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
    if (r.ok) setData(await r.json());
  }

  const { items, summary, mood, next, tip, portion } = data;
  const now = items.filter((i) => !i.done && (i.state === 'late' || i.state === 'now'));
  const later = items.filter((i) => !i.done && i.state === 'later');
  const done = items.filter((i) => i.done);
  const pct = summary.total ? Math.round((summary.done / summary.total) * 100) : 0;
  const blocks = ['Morning', 'Afternoon', 'Evening', 'Bedtime'].map((b) => [b, later.filter((i) => i.block === b)]).filter(([, l]) => l.length);
  const w = heroWords(data, hour);
  const h = { ...w, cls: CLS[w.period], deco: DECO[w.period]() };
  const sub = (i) => [i.category === 'meal' && portion ? portion : i.detail, `${i.state === 'late' ? 'was due' : 'due'} ${i.day ?? i.time}`].filter(Boolean).join(' · ');

  return (
    <>
      {tip ? (
        <section className={`tip tip-${tip.level}`} role={tip.level === 'alert' ? 'alert' : undefined}>
          <svg className="tip-ic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={tip.level === 'alert' ? '#C2560C' : '#E8B54A'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" /></svg>
          <span className="tip-text">{tip.text}{tip.link ? <> <Link href={tip.link}>More</Link></> : null}</span>
          <button type="button" className="tip-x" onClick={() => dismiss(tip.id)} aria-label="Dismiss for today">
            <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg>
          </button>
        </section>
      ) : null}

      <section className={`hero ${h.cls}`}>
        {h.deco}
        <div className="hero-cat">
          <Kitten mood={mood} hop={hop} size={140} />
          {mood === 'hungry' ? <div className="bubble">Meow!</div> : null}
        </div>
        <div className="hero-text">
          <div className="hero-title">{h.title}</div>
          <div className="hero-sub">{h.sub}</div>
          <div className="bar" role="progressbar" aria-label="Done today" aria-valuemin={0} aria-valuemax={summary.total} aria-valuenow={summary.done}><i style={{ width: `${pct}%` }} /></div>
          {next ? (
            <Link className="next" href="/dates">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>
              <span>{next.title}{next.when ? ` · ${next.when}` : ''}</span>
            </Link>
          ) : null}
        </div>
      </section>

      <div data-list>
        {now.length ? (
          <section className="group">
            <h2 className="label label-hot">Now</h2>
            {now.map((i) => (
              <button key={i.key} type="button" disabled={busy === i.slotId} onClick={() => press(i)}
                className={`task ${i.state === 'late' ? 'task-late' : 'task-now'}${busy === i.slotId ? ' ticking' : ''}`}>
                <Icon name={i.icon} />
                <span className="task-text">
                  <span className="task-name">{i.name}</span>
                  <span className="task-sub">{sub(i)}</span>
                </span>
                {i.state === 'late' ? <span className="late-tag">{spanText(i.lateMin)} late</span> : null}
                <span className="ring" aria-hidden="true" />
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
                    <button key={i.key} type="button" className={`row${busy === i.slotId ? ' ticking' : ''}`} disabled={busy === i.slotId} onClick={() => press(i)}>
                      <Icon name={i.icon} />
                      <span className="row-name">{i.name}{i.category === 'meal' && portion ? <small className="row-portion">{portion}</small> : null}</span>
                      <span className="row-time">{i.time}</span>
                      <span className="sr-only">Mark done</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </section>
        ) : null}

        {weighing ? (
          <div className="sheet-bg" onClick={(e) => { if (e.target === e.currentTarget) setWeighing(null); }}>
            <form className="sheet" onSubmit={saveWeight} role="dialog" aria-modal="true" aria-labelledby="weigh-title">
              <div className="sheet-head"><Icon name={weighing.icon} /><strong id="weigh-title">Weigh her</strong></div>
              <p className="small muted" style={{ margin: 0 }}>Weigh a bowl, then her sitting in it, and take the bowl away.</p>
              <label className="field">Weight in grams<input type="number" inputMode="numeric" autoFocus value={grams} onChange={(e) => { setGrams(e.target.value); setWeighErr(''); }} placeholder="e.g. 950" /></label>
              {weighErr ? <div className="note note-warn" role="alert">{weighErr}</div> : null}
              <button className="btn btn-primary btn-block" type="submit" disabled={busy === weighing.slotId}>Save and tick off</button>
              <div className="btn-row" style={{ justifyContent: 'space-between' }}>
                <button type="button" className="link-btn" onClick={() => setWeighing(null)}>Cancel</button>
                <button type="button" className="link-btn" onClick={() => { const id = weighing.slotId; setWeighing(null); tick(id); }}>Tick off without a weight</button>
              </div>
            </form>
          </div>
        ) : null}

        {!items.length ? <p className="empty">Nothing planned for today. Add tasks in Settings, Reminders and tasks.</p> : null}

        {done.length ? (
          <section className="group">
            <h2 className="label">Done · {done.length}</h2>
            <div className="chips">
              {done.map((i) => (
                <button key={i.key} type="button" className="chip" title="Tap to undo" onClick={() => tick(i.slotId)}>
                  <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="M5 12l5 5 9-10" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  {i.name}{i.doneBy && i.doneBy !== 'phone alert' && data.people > 1 ? <small> · {i.doneBy}</small> : null}
                  <span className="sr-only">, done at {i.doneAt}{i.doneBy ? ` by ${i.doneBy}` : ''}. Tap to undo.</span>
                </button>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </>
  );
}
