'use client';
// Add or edit a food. "Snap the label" reads the calories with on-phone text recognition; you check the numbers before saving.
import { useState } from 'react';
import { shrink, upload } from '@/lib/shrink';
import { parseLabel, parseChart } from '@/lib/label';

async function readText(dataUrl, onProgress) {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng', 1, { logger: (m) => m.status === 'recognizing text' && onProgress(Math.round(m.progress * 100)) });
  try {
    const { data } = await worker.recognize(dataUrl);
    return data.text;
  } finally {
    await worker.terminate();
  }
}

export default function FoodForm({ action, food, weightG, shareLeft = 100 }) {
  const f = food || {};
  const [kcal100, setKcal100] = useState(f.kcal_per_100g ?? '');
  const [unitG, setUnitG] = useState(f.unit_g ?? '');
  const [chart, setChart] = useState(f.chart_g_per_day ?? '');
  const [labelPhoto, setLabelPhoto] = useState(f.label_photo ?? '');
  const [chartPhoto, setChartPhoto] = useState(f.chart_photo ?? '');
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);

  async function snap(e, which) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setStatus({ kind: 'info', text: 'Reading the photo…' });
    try {
      const img = await shrink(file, 1800, 0.85);
      const id = await upload(which === 'label' ? 'label' : 'chart', img);
      const text = await readText(img, (p) => setStatus({ kind: 'info', text: `Reading the photo… ${p}%` }));
      if (which === 'label') {
        setLabelPhoto(id);
        const r = parseLabel(text);
        if (r.unitG) setUnitG(r.unitG);
        if (r.kcalPer100g) {
          setKcal100(r.kcalPer100g);
          setStatus({ kind: 'ok', text: `Found "${r.found}". That is ${r.kcalPer100g} kcal per 100 g${r.unitG ? `, ${r.unitG} g a pack` : ''}. Check it against the label.` });
        } else if (r.kcalPerUnit) {
          setStatus({ kind: 'warn', text: `Found ${r.kcalPerUnit} kcal per pack, but not the pack weight. Type the grams per pouch or can below.` });
        } else {
          setStatus({ kind: 'warn', text: 'Could not find the calories. Try a closer, sharper photo of the "calorie content" line, or type it in.' });
        }
      } else {
        setChartPhoto(id);
        const r = weightG ? parseChart(text, weightG) : null;
        if (r) { setChart(r.gPerDay); setStatus({ kind: 'ok', text: `For her weight the chart seems to say about ${r.gPerDay} g a day (${r.row.low}–${r.row.high} g). Check it against the photo.` }); }
        else setStatus({ kind: 'warn', text: weightG ? 'Saved the photo, but could not read the chart. Look at it and type the grams a day for her weight.' : 'Saved the photo. Weigh her first so the chart can be matched to her weight.' });
      }
    } catch (err) {
      setStatus({ kind: 'warn', text: `That did not work: ${err.message}` });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form action={action} className="card form">
      {f.id ? <input type="hidden" name="id" value={f.id} /> : null}
      <input type="hidden" name="label_photo" value={labelPhoto} />
      <input type="hidden" name="chart_photo" value={chartPhoto} />
      <div className="two">
        <label className="field">Food name<input name="name" defaultValue={f.name ?? ''} required maxLength={60} placeholder="e.g. Pouches" /></label>
        <label className="field">Kind<select name="kind" defaultValue={f.kind ?? 'wet'}><option value="wet">Wet</option><option value="dry">Dry</option></select></label>
      </div>
      <div className="btn-row">
        <label className="btn btn-sm">{busy ? 'Reading…' : 'Snap the label'}<input type="file" accept="image/*" capture="environment" hidden disabled={busy} onChange={(e) => snap(e, 'label')} /></label>
        <label className="btn btn-sm">Snap the feeding chart<input type="file" accept="image/*" capture="environment" hidden disabled={busy} onChange={(e) => snap(e, 'chart')} /></label>
      </div>
      {status ? <div className={`note note-${status.kind === 'warn' ? 'warn' : 'info'}`} role="status">{status.text}</div> : null}
      {labelPhoto || chartPhoto ? (
        <div className="thumbs">
          {labelPhoto ? <a href={`/photo/${labelPhoto}`} target="_blank"><img src={`/photo/${labelPhoto}`} alt="Label photo" /></a> : null}
          {chartPhoto ? <a href={`/photo/${chartPhoto}`} target="_blank"><img src={`/photo/${chartPhoto}`} alt="Feeding chart photo" /></a> : null}
        </div>
      ) : null}
      <div className="two">
        <label className="field">Calories per 100 g<input name="kcal_per_100g" type="number" step="0.1" min="10" max="700" required value={kcal100} onChange={(e) => setKcal100(e.target.value)} /><small>From "calorie content". kcal/kg ÷ 10.</small></label>
        <label className="field">Grams per pouch or can<input name="unit_g" type="number" step="1" min="1" max="2000" value={unitG} onChange={(e) => setUnitG(e.target.value)} placeholder="Wet only" /></label>
      </div>
      <div className="two">
        <label className="field">Share of her food (%)<input name="share" type="number" min="1" max="100" required defaultValue={f.share ?? (shareLeft || '')} /><small>{f.id || shareLeft === 100 ? 'e.g. 70 wet, 30 dry' : shareLeft ? `${shareLeft}% is left over` : 'Her other foods already make 100%'}</small></label>
        <label className="field">Chart says (g a day)<input name="chart_g_per_day" type="number" min="1" max="2000" value={chart} onChange={(e) => setChart(e.target.value)} placeholder="Optional" /></label>
      </div>
      <button className="btn btn-primary btn-block" type="submit">Save food</button>
    </form>
  );
}
