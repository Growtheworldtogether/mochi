// The database: Turso (hosted SQLite) on Vercel, a local file when you run it on your own computer.
import { createClient } from '@libsql/client';
import { mkdirSync } from 'node:fs';

let client = null;
let ready = null;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)`,
  `CREATE TABLE IF NOT EXISTS tasks (
     id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, detail TEXT, category TEXT NOT NULL DEFAULT 'care',
     every_days INTEGER NOT NULL DEFAULT 1, from_weeks INTEGER, to_weeks INTEGER, from_days INTEGER, to_days INTEGER, start_after INTEGER,
     repeat_until_done INTEGER NOT NULL DEFAULT 1, alarm INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1,
     sort INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS task_slots (
     id INTEGER PRIMARY KEY AUTOINCREMENT, task_id INTEGER NOT NULL, at TEXT NOT NULL, label TEXT, created_at TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS task_slots_task ON task_slots (task_id)`,
  `CREATE TABLE IF NOT EXISTS task_logs (
     id INTEGER PRIMARY KEY AUTOINCREMENT, task_id INTEGER NOT NULL, task_slot_id INTEGER NOT NULL, for_date TEXT NOT NULL,
     done_at TEXT NOT NULL, UNIQUE (task_slot_id, for_date))`,
  `CREATE INDEX IF NOT EXISTS task_logs_task ON task_logs (task_id, for_date)`,
  `CREATE TABLE IF NOT EXISTS reminders (
     id INTEGER PRIMARY KEY AUTOINCREMENT, task_slot_id INTEGER NOT NULL, for_date TEXT NOT NULL,
     sent_count INTEGER NOT NULL DEFAULT 0, last_sent_at TEXT, snoozed_until TEXT, alarm_at TEXT, UNIQUE (task_slot_id, for_date))`,
  `CREATE TABLE IF NOT EXISTS milestones (
     id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, detail TEXT, due_on TEXT, estimate INTEGER NOT NULL DEFAULT 0,
     done_on TEXT, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS health_logs (
     id INTEGER PRIMARY KEY AUTOINCREMENT, logged_on TEXT NOT NULL UNIQUE, weight_g INTEGER, stool TEXT, note TEXT)`,
];

export function databaseUrl() {
  return process.env.TURSO_DATABASE_URL || process.env.LIBSQL_URL || (process.env.VERCEL ? null : 'file:.data/mochi.db');
}

export function db() {
  if (!client) {
    const url = databaseUrl();
    if (!url) {
      const e = new Error('No database is connected. Add TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in Vercel, then redeploy.');
      e.code = 'NO_DATABASE';
      throw e;
    }
    if (url.startsWith('file:')) mkdirSync('.data', { recursive: true });
    client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN || undefined });
  }
  return client;
}

/** Tests use their own database. */
export function useClient(c) {
  client = c;
  ready = null;
}

// Columns added after the first version. Adding one that is already there fails harmlessly.
const ADDED = ['ALTER TABLE tasks ADD COLUMN from_days INTEGER', 'ALTER TABLE tasks ADD COLUMN to_days INTEGER', 'ALTER TABLE tasks ADD COLUMN start_after INTEGER'];

async function migrate() {
  ready ??= (async () => {
    await db().batch(SCHEMA, 'write');
    for (const sql of ADDED) await db().execute(sql).catch(() => {});
  })().catch((e) => { ready = null; throw e; });
  return ready;
}

/** Rows as plain objects. */
export async function q(sql, args = []) {
  await migrate();
  const r = await db().execute({ sql, args });
  return r.rows.map((row) => Object.fromEntries(r.columns.map((c, i) => [c, row[i]])));
}

export async function one(sql, args = []) {
  return (await q(sql, args))[0] ?? null;
}

export async function run(sql, args = []) {
  await migrate();
  const r = await db().execute({ sql, args });
  return { id: r.lastInsertRowid !== undefined ? Number(r.lastInsertRowid) : null, changed: r.rowsAffected };
}
