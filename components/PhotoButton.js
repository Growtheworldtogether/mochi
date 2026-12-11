'use client';
// Take or pick a photo, shrink it on the phone, save it, then refresh the page.
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { shrink, upload } from '@/lib/shrink';

export default function PhotoButton({ purpose, label = 'Add photo', className = 'btn btn-primary', extra = {}, onSaved }) {
  const input = useRef(null);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  async function pick(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setBusy(true); setError(null);
    try {
      const id = await upload(purpose, await shrink(f), typeof extra === 'function' ? extra() : extra);
      onSaved ? onSaved(id) : router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  }
  return (
    <>
      <button type="button" className={className} disabled={busy} onClick={() => input.current?.click()}>{busy ? 'Saving…' : label}</button>
      <input ref={input} type="file" accept="image/*" hidden onChange={pick} />
      {error ? <span className="err" role="alert">{error}</span> : null}
    </>
  );
}
