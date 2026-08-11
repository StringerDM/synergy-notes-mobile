import { Directory, File, Paths } from 'expo-file-system';

import { Note } from '../domain/note';
import { normalizeStoredNotes, sortNotes } from '../domain/noteUtils';
import { NotesStorage } from './NotesStorage';

export function createFileStorage(): NotesStorage {
  const directory = new Directory(Paths.document, 'synergy-notes');
  const notesFile = new File(directory, 'notes.json');

  async function initialize(): Promise<void> {
    if (!directory.exists) directory.create({ idempotent: true, intermediates: true });
    if (!notesFile.exists) {
      notesFile.create({ intermediates: true });
      notesFile.write('[]');
    }
  }

  async function getAll(): Promise<Note[]> {
    await initialize();
    try {
      return normalizeStoredNotes(JSON.parse(await notesFile.text()));
    } catch {
      return [];
    }
  }

  async function replaceAll(notes: Note[]): Promise<void> {
    await initialize();
    notesFile.write(JSON.stringify(sortNotes(notes), null, 2));
  }

  return {
    initialize,
    getAll,
    async save(note) {
      const next = (await getAll()).filter((item) => item.id !== note.id);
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
