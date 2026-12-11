import Link from 'next/link';
import Shell from '@/components/Shell';
import Confirm from '@/components/Confirm';
import FoodForm from '@/components/FoodForm';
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

      {foods.map((f) => (
        <details key={f.id} className="card">
          <summary style={{ fontWeight: 700, cursor: 'pointer' }}>Edit {f.name}</summary>
          <div style={{ marginTop: 10 }}><FoodForm action={saveFood} food={f} weightG={plan.weightG} /></div>
          <Confirm action={deleteFood} message={`Remove ${f.name}?`} fields={{ id: f.id }}>Remove this food</Confirm>
        </details>
      ))}
      <details className="card" open={!foods.length}>
        <summary style={{ fontWeight: 700, cursor: 'pointer' }}>+ Add a food</summary>
        <div style={{ marginTop: 10 }}><FoodForm action={saveFood} weightG={plan.weightG} /></div>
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
        <form action={saveSupply} className="form" style={{ marginTop: 12 }}>
          <div className="two">
            <label className="field">Name<input name="name" required maxLength={60} placeholder="Kitten pouches, litter…" /></label>
            <label className="field">Kind<select name="kind" defaultValue="food"><option value="food">Food</option><option value="litter">Litter</option><option value="other">Other</option></select></label>
          </div>
          <label className="field">Which food (for food)<select name="food_id" defaultValue=""><option value="">None</option>{foods.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label>
          <div className="two">
            <label className="field">Amount<input name="amount" type="number" step="0.1" min="0" placeholder="e.g. 12 or 1.5" /></label>
            <label className="field">Counted in<select name="unit" defaultValue="items"><option value="items">Pouches or cans</option><option value="g">Grams</option><option value="kg">Kilograms</option></select></label>
          </div>
          <div className="two">
            <label className="field">Grams in each pouch or can<input name="item_g" type="number" min="1" placeholder="e.g. 85" /></label>
            <label className="field">Litter: days one lasts<input name="guess_days" type="number" min="1" placeholder="A guess, e.g. 21" /></label>
          </div>
          <button className="btn btn-primary" type="submit">Add, counting from today</button>
        </form>
      </details>
    </Shell>
  );
}
