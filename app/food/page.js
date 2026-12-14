import Link from 'next/link';
import Shell from '@/components/Shell';
import Confirm from '@/components/Confirm';
import FoodForm from '@/components/FoodForm';
import SupplyForm from '@/components/SupplyForm';
import Icon from '@/components/Icon';
import { requireUser } from '@/lib/session';
import { isNight } from '@/lib/night';
import { q } from '@/lib/db';
import { portionPlan, mealsPerDay } from '@/lib/food';
import { supplyList } from '@/lib/supplies';
import { saveFood, deleteFood, saveSupply, openedNew, deleteSupply } from './actions';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Food & supplies' };

export default async function Food({ searchParams }) {
  const sp = await searchParams;
  const { s, now } = await requireUser();
  const meals = await mealsPerDay(s, now);
  const plan = await portionPlan(s, now, meals);
  const foods = await q('SELECT * FROM foods WHERE active = 1 ORDER BY id');
  const supplies = await supplyList(s, now);
  const shareSum = foods.reduce((a, f) => a + Number(f.share), 0);
  const shareLeft = Math.max(0, 100 - shareSum);

  return (
    <Shell active="health" ok={sp.ok} error={sp.error} night={isNight(now)}>
      <header>
        <div className="kicker"><Link href="/health">Health</Link></div>
        <h1 style={{ fontSize: 30, fontWeight: 800 }}>Food &amp; supplies</h1>
      </header>

      <section className="card">
        <h2>Her portions today</h2>
        {!plan.ready ? (
          <p className="small muted" style={{ margin: 0 }}>{plan.why === 'weight' ? <>Weigh her first: portions come from her weight. <Link href="/health">Add a weight</Link>.</> : 'Add her food below, ideally by snapping the label.'}</p>
        ) : (
          <>
            <p className="small muted" style={{ margin: 0 }}>About <strong>{plan.kcal} kcal a day</strong> for {plan.weightG} g at her age, over {plan.meals} meals.</p>
            <div className="portions">
              {plan.foods.map((f) => (
                <div key={f.id} className="portion">
                  <Icon name={f.kind === 'dry' ? 'bag' : 'bowl'} />
                  <div style={{ flex: 1 }}>
                    <strong>{f.name}</strong>
                    <div className="small muted">{f.gPerMeal} g a meal · {f.gPerDay} g a day{f.unitsPerDay ? ` · about ${f.unitsPerDay} pouches` : ''}</div>
                    {f.chartGap !== null && Math.abs(f.chartGap) > 20 ? <div className="small" style={{ color: '#9A4508', fontWeight: 600 }}>The label&apos;s chart says {Math.round(f.chart * (Number(f.share) / 100))} g a day: {Math.abs(f.chartGap)}% {f.chartGap > 0 ? 'less' : 'more'}. Ask your vet which to follow.</div> : null}
                  </div>
                </div>
              ))}
            </div>
            <p className="small muted" style={{ margin: 0 }}>A starting point from the usual vet formula. Weigh her weekly: the amounts follow her weight, and if your vet gives you a number, use theirs.</p>
          </>
        )}
      </section>

      {foods.length > 1 && shareSum !== 100 ? (
        <div className="note note-warn">Her foods&apos; shares add up to {shareSum}%, not 100%. The app scales them to fit, but set them so they total 100% to be sure the split is what you meant.</div>
      ) : null}

      {foods.map((f) => (
        <details key={f.id} className="card">
          <summary style={{ fontWeight: 700, cursor: 'pointer' }}>Edit {f.name}</summary>
          <div style={{ marginTop: 10 }}><FoodForm action={saveFood} food={f} weightG={plan.weightG} /></div>
          <Confirm action={deleteFood} message={`Remove ${f.name}?`} fields={{ id: f.id }}>Remove this food</Confirm>
        </details>
      ))}
      <details className="card" open={!foods.length}>
        <summary style={{ fontWeight: 700, cursor: 'pointer' }}>+ Add a food</summary>
        <div style={{ marginTop: 10 }}><FoodForm action={saveFood} weightG={plan.weightG} shareLeft={foods.length ? shareLeft : 100} /></div>
      </details>

      <section className="group">
        <h2 className="label">Supplies</h2>
        {supplies.length ? (
          <div className="menu">
            {supplies.map((x) => (
              <div key={x.id} className="item" style={{ alignItems: 'flex-start' }}>
                <Icon name={x.kind === 'litter' ? 'scoop' : x.kind === 'food' ? 'bag' : 'star'} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div>{x.name}</div>
                  <small style={{ color: x.left !== null && x.left <= 5 ? '#9A4508' : undefined, fontWeight: x.left !== null && x.left <= 5 ? 700 : 500 }}>{x.text}{x.on ? ` · until ${x.on}` : ''}</small>
                  <div className="btn-row" style={{ marginTop: 8 }}>
                    <form action={openedNew}><input type="hidden" name="id" value={x.id} /><button className="btn btn-sm" type="submit">Opened a new one</button></form>
                    <Confirm action={deleteSupply} message={`Remove ${x.name}?`} fields={{ id: x.id }} className="link-btn">Remove</Confirm>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : <p className="empty">Add her food and litter to get a reminder about 5 days before they run out.</p>}
      </section>

      <details className="card">
        <summary style={{ fontWeight: 700, cursor: 'pointer' }}>+ Add a supply</summary>
        <SupplyForm action={saveSupply} foods={foods.map((f) => ({ id: f.id, name: f.name, kind: f.kind, unit_g: f.unit_g }))} />
      </details>
    </Shell>
  );
}
