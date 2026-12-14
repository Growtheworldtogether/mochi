'use client';
import { useState } from 'react';
import PhotoButton from './PhotoButton';

export default function RecordForm({ action, kinds, today }) {
  const [photo, setPhoto] = useState('');
  const [kind, setKind] = useState('vaccine');
  return (
    <form action={action} className="form" style={{ marginTop: 12 }}>
      <input type="hidden" name="photo" value={photo} />
      <div className="two">
        <label className="field">Type<select name="kind" value={kind} onChange={(e) => setKind(e.target.value)}>{Object.entries(kinds).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label className="field">Date given<input type="date" name="given_on" defaultValue={today} max={today} /></label>
      </div>
      {kind === 'vaccine' ? (
        <label className="field">Next dose in<select name="gap_weeks" defaultValue=""><option value="">Vet hasn&apos;t said yet</option><option value="3">3 weeks</option><option value="4">4 weeks</option><option value="0">No more doses</option></select><small>Sets the real dates for the next doses in place of the estimates.</small></label>
      ) : null}
      <label className="field">Name (optional)<input name="title" maxLength={100} placeholder="e.g. FVRCP first dose" /></label>
      <label className="field">Note (optional)<input name="note" maxLength={300} placeholder="Batch number, next due date…" /></label>
      <div className="btn-row">
        <PhotoButton purpose="record" label={photo ? 'Photo added ✓' : 'Add a photo of the paper'} className="btn btn-sm" onSaved={(id) => setPhoto(String(id))} />
      </div>
      <button className="btn btn-primary" type="submit">Save record</button>
    </form>
  );
}
