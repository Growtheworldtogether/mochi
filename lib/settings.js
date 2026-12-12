import { cache } from 'react';
import { q, run } from './db.js';

export const DEFAULTS = {
  kitten_name: 'Mochi',
  kitten_birth: null,
  kitten_breed: 'Turkish Angora',
  came_home: null,
  timezone: 'Africa/Lagos',
  dismissed: null,
  photo_id: null,
  vet_name: null, vet_phone: null, vet_address: null, er_name: null, er_phone: null, microchip: null, insurance: null,
  password_hash: null,
  session_secret: null,
  api_token: null,
  reminders_on: '1',
  ntfy_server: 'https://ntfy.sh',
  ntfy_topic: null,
  ntfy_token: null,
  repeat_minutes: '5',
  alarm_after: '15',
  quiet_on: '1',
  quiet_start: '00:00',
  quiet_end: '06:30',
  last_cron: null,
};

/** Read once per page load (React keeps the result for the rest of that request). */
export const getSettings = cache(readSettings);

async function readSettings() {
  const rows = await q('SELECT key, value FROM settings');
  const saved = Object.fromEntries(rows.filter((r) => r.value !== null && r.value !== '').map((r) => [r.key, r.value]));
  return { ...DEFAULTS, ...saved };
}

export async function putSettings(values) {
  for (const [k, v] of Object.entries(values)) {
    await run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', [k, v === null || v === undefined ? null : String(v)]);
  }
}

export function on(v) {
  return v === true || v === '1' || v === 1;
}
