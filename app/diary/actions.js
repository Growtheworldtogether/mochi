'use server';
import { requireUser } from '@/lib/session';
import { run } from '@/lib/db';
import { ok } from '@/lib/flash';

export async function deletePhoto(form) {
  await requireUser();
  await run("DELETE FROM photos WHERE id = ? AND purpose = 'diary'", [Number(form.get('id'))]);
  ok('/diary', 'Photo deleted.');
}

export async function toggleFirst(form) {
  await requireUser();
  await run("UPDATE photos SET first = 1 - first WHERE id = ? AND purpose = 'diary'", [Number(form.get('id'))]);
  ok('/diary', 'Updated.');
}
