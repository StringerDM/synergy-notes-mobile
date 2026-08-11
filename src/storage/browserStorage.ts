import { normalizeStoredNotes, sortNotes } from '../domain/noteUtils';
import { Note } from '../domain/note';
import { NotesStorage } from './NotesStorage';

function getLocalStorage(): Storage {
  try {
    if (typeof globalThis.localStorage !== 'undefined') return globalThis.localStorage;
  } catch {
    // The user will receive a clear error below.
  }
  throw new Error('Браузер запретил доступ к локальному хранилищу. Измените настройки приватности.');
}

function readValue(key: string): string | null {
  try {
    return getLocalStorage().getItem(key);
  } catch {
    throw new Error('Не удалось прочитать локальное хранилище браузера.');
  }
}

function writeValue(key: string, value: string): void {
  try {
    getLocalStorage().setItem(key, value);
  } catch {
    throw new Error('Не удалось сохранить заметки. Проверьте доступ и свободное место хранилища браузера.');
  }
}

function parseNotes(raw: string | null): Note[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    const normalized = normalizeStoredNotes(parsed);
    if (!Array.isArray(parsed) || normalized.length !== parsed.length) throw new Error();
    return normalized;
  } catch {
    throw new Error('Локальное хранилище содержит повреждённые данные и не было изменено.');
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
