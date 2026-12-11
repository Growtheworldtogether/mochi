import { fromPhone } from '@/lib/api';
import { slotById, markDone } from '@/lib/today';

/** "Mark done" on an alert. Only for today: an old alert tapped tomorrow changes nothing. */
export async function POST(request, { params }) {
  const c = await fromPhone(request);
  if (c.error) return c.error;
  const { slot: id, date } = await params;
  if (date !== c.now.toISODate()) return Response.json({ ok: false, message: 'That reminder was for another day.' }, { status: 409 });
  const slot = await slotById(id);
  if (!slot) return Response.json({ ok: false }, { status: 404 });
  await markDone(slot, c.now, 'phone alert');
  return Response.json({ ok: true });
}
