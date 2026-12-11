'use client';
import { useState } from 'react';

/** A read-only value with a Copy button. */
export default function CopyBox({ value, label, big = false }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 1500); } catch {}
  };
  if (big) return <button className="btn btn-sm btn-primary" type="button" onClick={copy}>{done ? 'Copied' : label}</button>;
  return (
    <div className="copyrow" style={{ marginTop: 6 }}>
      <input value={value} readOnly aria-label={label} onFocus={(e) => e.target.select()} />
      <button className="btn btn-sm" type="button" onClick={copy}>{done ? 'Copied' : 'Copy'}</button>
    </div>
  );
}
