import { DateTime } from 'luxon';

/** Now, in her owner's time zone. Tests pass a fixed moment instead. */
export function nowIn(tz, fixed) {
  return (fixed ? DateTime.fromISO(fixed, { zone: tz }) : DateTime.now()).setZone(tz);
}

/** That day at "HH:MM". */
export function at(day, hm) {
  const [h, m] = hm.split(':').map(Number);
  return day.set({ hour: h, minute: m, second: 0, millisecond: 0 });
}

/** "17:00" → "5:00 PM". */
export function pretty(hm) {
  const [h, m] = hm.split(':').map(Number);
  return DateTime.fromObject({ hour: h, minute: m }).toFormat('h:mm a');
}

/** Accepts "5pm", "5:30 pm", "17:30", "0730". Returns "HH:MM" or null. */
export function parseTime(text) {
  const t = String(text ?? '').toLowerCase().replace(/\s+/g, '');
  const m = t.match(/^(\d{1,2})(?::?(\d{2}))?(am|pm)?$/);
  if (!m) return null;
  let h = Number(m[1]);
  const min = m[2] ? Number(m[2]) : 0;
  if (m[3]) {
    if (h < 1 || h > 12) return null;
    h = (h % 12) + (m[3] === 'pm' ? 12 : 0);
  }
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

/** "18 min", "2 h 5 min", "3 days". */
export function span(minutes) {
  if (minutes >= 1440) {
    const d = Math.floor(minutes / 1440);
    return `${d} ${d === 1 ? 'day' : 'days'}`;
  }
  if (minutes >= 60) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${h} h${m ? ` ${m} min` : ''}`;
  }
  return `${Math.max(1, minutes)} min`;
}

export function utc(dt) {
  return dt.toUTC().toISO();
}

export function fromUtc(iso, tz) {
  return iso ? DateTime.fromISO(iso, { zone: 'utc' }).setZone(tz) : null;
}

export function daysBetween(a, b) {
  return Math.round(DateTime.fromISO(b).diff(DateTime.fromISO(a), 'days').days);
}
