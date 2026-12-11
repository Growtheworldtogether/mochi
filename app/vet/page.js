import Link from 'next/link';
import { DateTime } from 'luxon';
import Shell from '@/components/Shell';
import Confirm from '@/components/Confirm';
import Icon from '@/components/Icon';
import RecordForm from '@/components/RecordForm';
import { requireUser } from '@/lib/session';
import { isNight } from '@/lib/night';
import { q } from '@/lib/db';
import { saveVetCard, addRecord, deleteRecord } from './actions';
import { KINDS } from '@/lib/records';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Vet card' };

const DANGERS = [
  ['Lilies', 'Any part, even pollen or vase water. Can cause kidney failure.'],
  ['Onions, garlic, chives, leeks', 'Raw, cooked or powdered, including in sauces and baby food.'],
  ['Chocolate, coffee, energy drinks', 'Caffeine and theobromine.'],
  ['Grapes and raisins', 'Can harm the kidneys.'],
  ['Human painkillers', 'Paracetamol (acetaminophen) and ibuprofen are dangerous even in small amounts.'],
  ['Xylitol', 'A sweetener in sugar-free gum, sweets and some peanut butter.'],
  ['Dog flea treatments', 'Many contain permethrin, which is toxic to cats.'],
  ['String, thread, hair ties, ribbon', 'Can be swallowed and block the gut.'],
];

const tel = (p) => `tel:${String(p).replace(/[^\d+]/g, '')}`;

export default async function Vet({ searchParams }) {
  const sp = await searchParams;
  const { s, now } = await requireUser();
  const records = await q('SELECT * FROM records ORDER BY given_on DESC, id DESC');

  return (
    <Shell active="dates" ok={sp.ok} error={sp.error} night={isNight(now)}>
      <header>
        <div className="kicker"><Link href="/dates">Vet &amp; dates</Link></div>
        <h1 style={{ fontSize: 30, fontWeight: 800 }}>Vet card</h1>
      </header>

      <div className="two">
        {s.vet_phone ? <a className="btn btn-primary" href={tel(s.vet_phone)}>Call {s.vet_name || 'the vet'}</a> : null}
        {s.er_phone ? <a className="btn btn-danger" href={tel(s.er_phone)}>Call emergency vet</a> : null}
      </div>

      <details className="card" open={!s.vet_phone}>
        <summary style={{ fontWeight: 700, cursor: 'pointer' }}>Vet details</summary>
        <form action={saveVetCard} className="form" style={{ marginTop: 12 }}>
          <div className="two">
            <label className="field">Vet or clinic<input name="vet_name" defaultValue={s.vet_name ?? ''} maxLength={120} /></label>
            <label className="field">Phone<input name="vet_phone" type="tel" defaultValue={s.vet_phone ?? ''} maxLength={40} /></label>
          </div>
          <label className="field">Address<input name="vet_address" defaultValue={s.vet_address ?? ''} maxLength={200} /></label>
          <div className="two">
            <label className="field">24-hour emergency vet<input name="er_name" defaultValue={s.er_name ?? ''} maxLength={120} /></label>
            <label className="field">Emergency phone<input name="er_phone" type="tel" defaultValue={s.er_phone ?? ''} maxLength={40} /></label>
          </div>
          <div className="two">
            <label className="field">Microchip number<input name="microchip" defaultValue={s.microchip ?? ''} maxLength={40} /></label>
            <label className="field">Insurance<input name="insurance" defaultValue={s.insurance ?? ''} maxLength={200} placeholder="Company and policy" /></label>
          </div>
          <button className="btn btn-primary btn-block" type="submit">Save</button>
        </form>
      </details>

      {s.vet_address || s.microchip || s.insurance ? (
        <section className="card small">
          {s.vet_address ? <div><strong>Vet:</strong> {s.vet_address}</div> : null}
          {s.microchip ? <div><strong>Microchip:</strong> {s.microchip}</div> : null}
          {s.insurance ? <div><strong>Insurance:</strong> {s.insurance}</div> : null}
        </section>
      ) : null}

      <section className="group">
        <h2 className="label">Records</h2>
        {records.length ? (
          <div className="menu">
            {records.map((r) => (
              <div key={r.id} className="item" style={{ alignItems: 'flex-start' }}>
                <Icon name={r.kind === 'vaccine' || r.kind === 'deworm' || r.kind === 'flea' ? 'pill' : 'heart'} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div>{r.title}</div>
                  <small>{KINDS[r.kind]}{r.given_on ? ` · ${DateTime.fromISO(r.given_on).toFormat('LLL d, yyyy')}` : ''}{r.note ? ` · ${r.note}` : ''}</small>
                  {r.photo ? <div className="thumbs" style={{ marginTop: 6 }}><a href={`/photo/${r.photo}`} target="_blank"><img src={`/photo/${r.photo}`} alt={`Paper for ${r.title}`} /></a></div> : null}
                </div>
                <Confirm action={deleteRecord} message="Delete this record?" fields={{ id: r.id }} className="link-btn">Delete</Confirm>
              </div>
            ))}
          </div>
        ) : <p className="empty">Add each vaccine, deworming and flea treatment, with a photo of the vet&apos;s paper.</p>}
      </section>
      <details className="card">
        <summary style={{ fontWeight: 700, cursor: 'pointer' }}>+ Add a record</summary>
        <RecordForm action={addRecord} kinds={KINDS} today={now.toISODate()} />
      </details>

      <section className="card">
        <h2>Dangerous for cats</h2>
        <ul className="dangers">{DANGERS.map(([a, b]) => <li key={a}><strong>{a}.</strong> {b}</li>)}</ul>
        <div className="note note-warn">If she eats any of these, call your vet or the emergency vet straight away, even if she seems fine. Do not try to make her sick unless a vet tells you to.</div>
      </section>
    </Shell>
  );
}
