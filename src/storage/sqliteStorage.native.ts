import * as SQLite from 'expo-sqlite';

import { Note } from '../domain/note';
import { normalizeStoredNotes } from '../domain/noteUtils';
import { NotesStorage } from './NotesStorage';

interface NoteRow {
  id: string;
  title: string;
  note_date: string;
  note_time: string;
  content: string;
  created_at: string;
  updated_at: string;
}

function rowToNote(row: NoteRow): Note {
  return {
    id: row.id,
    title: row.title,
    date: row.note_date,
    time: row.note_time,
    content: row.content,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createSQLiteStorage(): NotesStorage {
  let database: SQLite.SQLiteDatabase | null = null;

  async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
    if (!database) database = await SQLite.openDatabaseAsync('synergy-notes.db');
    return database;
  }

  async function initialize(): Promise<void> {
    const db = await getDatabase();
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS notes (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        note_date TEXT NOT NULL,
        note_time TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS notes_event_index ON notes(note_date, note_time);
    `);
  }

  async function save(note: Note): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO notes (id, title, note_date, note_time, content, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         title = excluded.title,
         note_date = excluded.note_date,
         note_time = excluded.note_time,
         content = excluded.content,
         updated_at = excluded.updated_at`,
      note.id,
      note.title,
      note.date,
      note.time,
      note.content,
      note.createdAt,
      note.updatedAt,
    );
  }

  return {
    initialize,
    async getAll() {
      const db = await getDatabase();
      const rows = await db.getAllAsync<NoteRow>(
        'SELECT * FROM notes ORDER BY note_date DESC, note_time DESC, updated_at DESC',
      );
      return normalizeStoredNotes(rows.map(rowToNote));
    },
    save,
    async remove(id) {
      const db = await getDatabase();
      await db.runAsync('DELETE FROM notes WHERE id = ?', id);
    },
    async replaceAll(notes) {
      const db = await getDatabase();
      await db.withTransactionAsync(async () => {
        await db.runAsync('DELETE FROM notes');
        for (const note of notes) await save(note);
      });
    },
    async clear() {
      const db = await getDatabase();
      await db.runAsync('DELETE FROM notes');
    },
  };
}
