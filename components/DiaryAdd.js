'use client';
import { useState } from 'react';
import PhotoButton from './PhotoButton';

/** Caption and "first" are read when the photo is picked. */
export default function DiaryAdd({ today }) {
  const [caption, setCaption] = useState('');
  const [first, setFirst] = useState(false);
  const [day, setDay] = useState(today);
  return (
    <div className="card form">
      <h2>Add today&apos;s photo</h2>
      <label className="field">Caption (optional)<input value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={200} placeholder="First time on the scratching post!" /></label>
      <div className="two">
        <label className="field">Day<input type="date" value={day} max={today} onChange={(e) => setDay(e.target.value)} /></label>
        <label className="switch" style={{ alignSelf: 'end' }}><span>A first</span><input type="checkbox" checked={first} onChange={(e) => setFirst(e.target.checked)} /></label>
      </div>
      <PhotoButton purpose="diary" label="Take or pick a photo" className="btn btn-primary btn-block" extra={() => ({ caption, first, taken_on: day })} />
    </div>
  );
}
