// The database: Turso (hosted SQLite) on Vercel, a local file when you run it on your own computer.
import { createClient } from '@libsql/client';
import { mkdirSync } from 'node:fs';

let client = null;
let ready = null;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)`,
  `CREATE TABLE IF NOT EXISTS tasks (
     id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, detail TEXT, category TEXT NOT NULL DEFAULT 'care',
     every_days INTEGER NOT NULL DEFAULT 1, from_weeks INTEGER, to_weeks INTEGER, from_days INTEGER, to_days INTEGER, start_after INTEGER, icon TEXT,
     repeat_until_done INTEGER NOT NULL DEFAULT 1, alarm INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1,
     sort INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS task_slots (
     id INTEGER PRIMARY KEY AUTOINCREMENT, task_id INTEGER NOT NULL, at TEXT NOT NULL, label TEXT, created_at TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS task_slots_task ON task_slots (task_id)`,
  `CREATE TABLE IF NOT EXISTS task_logs (
     id INTEGER PRIMARY KEY AUTOINCREMENT, task_id INTEGER NOT NULL, task_slot_id INTEGER NOT NULL, for_date TEXT NOT NULL,
     done_at TEXT NOT NULL, done_by TEXT, UNIQUE (task_slot_id, for_date))`,
  `CREATE INDEX IF NOT EXISTS task_logs_task ON task_logs (task_id, for_date)`,
  `CREATE TABLE IF NOT EXISTS reminders (
     id INTEGER PRIMARY KEY AUTOINCREMENT, task_slot_id INTEGER NOT NULL, for_date TEXT NOT NULL,
     sent_count INTEGER NOT NULL DEFAULT 0, last_sent_at TEXT, snoozed_until TEXT, alarm_at TEXT, UNIQUE (task_slot_id, for_date))`,
  `CREATE TABLE IF NOT EXISTS milestones (
     id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, detail TEXT, due_on TEXT, estimate INTEGER NOT NULL DEFAULT 0,
     done_on TEXT, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS people (
     id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, owner INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS foods (
     id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'wet', kcal_per_100g REAL NOT NULL,
     share INTEGER NOT NULL DEFAULT 100, unit_g REAL, chart_g_per_day REAL, label_photo INTEGER, chart_photo INTEGER, active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS supplies (
     id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'food', food_id INTEGER,
     size_g REAL, item_g REAL, items INTEGER, guess_days INTEGER, opened_on TEXT, last_lasted_days INTEGER,
     warned_on TEXT, warned_level INTEGER, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS records (
     id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, title TEXT NOT NULL, given_on TEXT, note TEXT, photo INTEGER, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS photos (
     id INTEGER PRIMARY KEY AUTOINCREMENT, purpose TEXT NOT NULL DEFAULT 'diary', taken_on TEXT NOT NULL, caption TEXT, first INTEGER NOT NULL DEFAULT 0,
     mime TEXT NOT NULL DEFAULT 'image/jpeg', data TEXT NOT NULL, created_at TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS photos_purpose ON photos (purpose, taken_on)`,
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
const ADDED = ['ALTER TABLE tasks ADD COLUMN from_days INTEGER', 'ALTER TABLE tasks ADD COLUMN to_days INTEGER', 'ALTER TABLE tasks ADD COLUMN start_after INTEGER', 'ALTER TABLE tasks ADD COLUMN icon TEXT', 'ALTER TABLE task_logs ADD COLUMN done_by TEXT'];

const SCHEMA_VERSION = String(ADDED.length);

async function migrate() {
  ready ??= (async () => {
    // One trip: create anything missing and read which additions are done.
    const res = await db().batch([...SCHEMA, { sql: "SELECT value FROM settings WHERE key = 'schema_version'", args: [] }], 'write');
    const have = res.at(-1).rows[0]?.[0];
    if (have !== SCHEMA_VERSION) {
      for (const sql of ADDED) await db().execute(sql).catch(() => {});
      await db().execute({ sql: "INSERT INTO settings (key, value) VALUES ('schema_version', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", args: [SCHEMA_VERSION] });
    }
  })().catch((e) => { ready = null; throw e; });
  return ready;
}

/** Rows as plain objects. */
export async function q(sql, args = []) {
  await migrate();
  if (process.env.COUNT_QUERIES) console.log('Q', sql.slice(0, 60).replace(/\s+/g, ' '));
  if (process.env.FAKE_LATENCY) await new Promise((ok) => setTimeout(ok, Number(process.env.FAKE_LATENCY)));
  const r = await db().execute({ sql, args });
  return r.rows.map((row) => Object.fromEntries(r.columns.map((c, i) => [c, row[i]])));
}

export async function one(sql, args = []) {
  return (await q(sql, args))[0] ?? null;
}

export async function run(sql, args = []) {
  await migrate();
  if (process.env.COUNT_QUERIES) console.log('Q', sql.slice(0, 60).replace(/\s+/g, ' '));
  const r = await db().execute({ sql, args });
  return { id: r.lastInsertRowid !== undefined ? Number(r.lastInsertRowid) : null, changed: r.rowsAffected };
}
