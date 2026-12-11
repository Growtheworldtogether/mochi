import { fromPhone } from '@/lib/api';
import { slotById } from '@/lib/today';
import { snooze } from '@/lib/reminders';

export async function POST(request, { params }) {
  const c = await fromPhone(request);
  if (c.error) return c.error;
  const { slot: id, date } = await params;
  if (date !== c.now.toISODate()) return Response.json({ ok: false, message: 'That reminder was for another day.' }, { status: 409 });
  const slot = await slotById(id);
  if (!slot) return Response.json({ ok: false }, { status: 404 });
  await snooze(slot, 10, c.now);
  return Response.json({ ok: true });
}
