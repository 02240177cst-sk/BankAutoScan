import * as SQLite from 'expo-sqlite';
import { Draft, FormRecord, Status } from './types';
import { SAMPLES } from './ocr';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDb() {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('autoscan4.db');
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS forms (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          form_id TEXT UNIQUE NOT NULL,
          status TEXT NOT NULL,
          confidence REAL NOT NULL,
          fields TEXT NOT NULL,
          created_at INTEGER NOT NULL,
          registered_at INTEGER,
          photos TEXT NOT NULL DEFAULT '[]'
        );
      `);
      return db;
    })();
  }
  return dbPromise;
}

type Row = {
  id: number; form_id: string; status: Status; confidence: number;
  fields: string; created_at: number; registered_at: number | null; photos: string;
};

const toRecord = (r: Row): FormRecord => ({
  id: r.id, formId: r.form_id, status: r.status, confidence: r.confidence,
  fields: JSON.parse(r.fields), photos: JSON.parse(r.photos || '[]'), createdAt: r.created_at, registeredAt: r.registered_at,
});

export async function listForms(): Promise<FormRecord[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Row>('SELECT * FROM forms ORDER BY created_at ASC');
  return rows.map(toRecord);
}

// Insert, or update when the same formId already exists (pending -> registered).
export async function upsertForm(d: Draft, status: Status) {
  const db = await getDb();
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO forms (form_id, status, confidence, fields, created_at, registered_at, photos)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(form_id) DO UPDATE SET
       status = excluded.status,
       confidence = excluded.confidence,
       fields = excluded.fields,
       registered_at = excluded.registered_at,
       photos = excluded.photos`,
    [d.formId, status, d.confidence, JSON.stringify(d.fields), now,
     status === 'registered' ? now : null, JSON.stringify(d.photos)]
  );
}

export async function seedIfEmpty() {
  const db = await getDb();
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM forms');
  if (row && row.n === 0) {
    for (const s of SAMPLES) await upsertForm(s, 'pending');
  }
}