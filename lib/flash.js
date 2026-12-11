import { redirect } from 'next/navigation';

export const ok = (path, msg) => redirect(`${path}?ok=${encodeURIComponent(msg)}`);
export const fail = (path, msg) => redirect(`${path}?error=${encodeURIComponent(msg)}`);
