'use server';
import { requireUser } from '@/lib/session';
import { putSettings } from '@/lib/settings';
import { run } from '@/lib/db';
import { utc } from '@/lib/time';
import { ok, fail } from '@/lib/flash';
import { KINDS } from '@/lib/records';
import { planVaccines } from '@/lib/vaccines';

const t = (form, k, max = 120) => String(form.get(k) || '').trim().slice(0, max) || null;

export async function saveVetCard(form) {
  await requireUser();
  await putSettings({
    vet_name: t(form, 'vet_name'), vet_phone: t(form, 'vet_phone', 40), vet_address: t(form, 'vet_address', 200),
    er_name: t(form, 'er_name'), er_phone: t(form, 'er_phone', 40), microchip: t(form, 'microchip', 40), insurance: t(form, 'insurance', 200),
  });
  ok('/vet', 'Vet card saved.');
}


export async function addRecord(form) {
  const { s, now } = await requireUser();
  const kind = KINDS[form.get('kind')] ? String(form.get('kind')) : 'other';
  const date = String(form.get('given_on') || '');
  if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > now.toISODate())) fail('/vet', 'Pick the day it was given.');
  const photo = Number(form.get('photo')) || null;
  await run('INSERT INTO records (kind, title, given_on, note, photo, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [kind, t(form, 'title', 100) || KINDS[kind], date || null, t(form, 'note', 300), photo, utc(now)]);
  const gap = String(form.get('gap_weeks') ?? '');
  if (kind === 'vaccine' && date && gap === '0') {
    await run("DELETE FROM milestones WHERE done_on IS NULL AND title LIKE 'Vaccine%'");
    ok('/vet', 'Record added. No more vaccine dates on the list.');
  }
  if (kind === 'vaccine' && date && (gap === '3' || gap === '4')) {
    const dates = await planVaccines(s, date, Number(gap));
    const fmt = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    ok('/vet', dates.length ? `Record added. Next doses: ${dates.map(fmt).join(', ')}.` : 'Record added. She is past 16 weeks, so no more doses were added.');
  }
  ok('/vet', 'Record added.');
}

export async function deleteRecord(form) {
  await requireUser();
  await run('DELETE FROM records WHERE id = ?', [Number(form.get('id'))]);
  ok('/vet', 'Record deleted.');
}
