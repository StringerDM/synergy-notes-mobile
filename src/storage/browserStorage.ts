import { normalizeStoredNotes, sortNotes } from '../domain/noteUtils';
import { Note } from '../domain/note';
import { NotesStorage } from './NotesStorage';

const memoryFallback = new Map<string, string>();

function readValue(key: string): string | null {
  try {
    if (typeof globalThis.localStorage !== 'undefined') return globalThis.localStorage.getItem(key);
  } catch {
    // Private browser modes may deny localStorage access.
  }
  return memoryFallback.get(key) ?? null;
}

function writeValue(key: string, value: string): void {
  try {
    if (typeof globalThis.localStorage !== 'undefined') {
      globalThis.localStorage.setItem(key, value);
      return;
    }
  } catch {
    // Keep the application usable for the current session.
  }
  memoryFallback.set(key, value);
}

function parseNotes(raw: string | null): Note[] {
  if (!raw) return [];
  try {
    return normalizeStoredNotes(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function createBrowserStorage(key: string): NotesStorage {
  async function getAll(): Promise<Note[]> {
    return parseNotes(readValue(key));
  }

  async function replaceAll(notes: Note[]): Promise<void> {
    writeValue(key, JSON.stringify(sortNotes(notes)));
  }

  return {
    async initialize() {
      if (!readValue(key)) await replaceAll([]);
    },
    getAll,
    async save(note) {
      const current = await getAll();
      const next = current.filter((item) => item.id !== note.id);
      next.push(note);
      await replaceAll(next);
    },
    async remove(id) {
      await replaceAll((await getAll()).filter((note) => note.id !== id));
    },
    replaceAll,
    async clear() {
      await replaceAll([]);
    },
  };
}
