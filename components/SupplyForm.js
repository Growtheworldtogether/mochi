'use client';
// Add a supply. Only the fields that matter for its kind show, and picking a saved food fills in its pouch size.
import { useState } from 'react';

export default function SupplyForm({ action, foods }) {
  const [kind, setKind] = useState('food');
  const [unit, setUnit] = useState('items');
  const [name, setName] = useState('');
  const [itemG, setItemG] = useState('');

  function pickFood(id) {
    const f = foods.find((x) => String(x.id) === id);
    if (!f) return;
    if (f.unit_g) setItemG(String(f.unit_g));
    if (!name.trim()) setName(f.name);
    if (f.kind === 'dry' && unit === 'items') setUnit('kg');
  }

  return (
    <form action={action} className="form" style={{ marginTop: 12 }}>
      <div className="two">
        <label className="field">Kind<select name="kind" value={kind} onChange={(e) => setKind(e.target.value)}><option value="food">Food</option><option value="litter">Litter</option><option value="other">Other</option></select></label>
        <label className="field">Name<input name="name" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder={kind === 'litter' ? 'e.g. Litter' : kind === 'food' ? 'e.g. Pouches' : 'e.g. Treats'} /></label>
      </div>
      {kind === 'food' ? (
        <>
          {foods.length ? (
            <label className="field">Which food<select name="food_id" defaultValue="" onChange={(e) => pickFood(e.target.value)}><option value="">Pick one</option>{foods.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label>
          ) : null}
          <div className="two">
            <label className="field">Amount<input name="amount" type="number" step="0.1" min="0" placeholder={unit === 'items' ? 'e.g. 12' : 'e.g. 1.5'} /></label>
            <label className="field">Counted in<select name="unit" value={unit} onChange={(e) => setUnit(e.target.value)}><option value="items">Pouches or cans</option><option value="g">Grams</option><option value="kg">Kilograms</option></select></label>
          </div>
          {unit === 'items' ? (
            <label className="field">Grams in each pouch or can<input name="item_g" type="number" min="1" value={itemG} onChange={(e) => setItemG(e.target.value)} placeholder="e.g. 85" /></label>
          ) : null}
        </>
      ) : (
        <label className="field">Days one lasts<input name="guess_days" type="number" min="1" placeholder="A guess, e.g. 21" /><small>The app learns the real number after you open the next one.</small></label>
      )}
      <button className="btn btn-primary" type="submit">Add, counting from today</button>
    </form>
  );
}
