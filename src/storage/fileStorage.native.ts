import { Directory, File, Paths } from 'expo-file-system';

import { Note } from '../domain/note';
import { normalizeStoredNotes, sortNotes } from '../domain/noteUtils';
import { NotesStorage } from './NotesStorage';

export function createFileStorage(): NotesStorage {
  const directory = new Directory(Paths.document, 'synergy-notes');
  const notesFile = new File(directory, 'notes.json');
  const backupFile = new File(directory, 'notes.backup.json');
  const temporaryFile = new File(directory, 'notes.tmp.json');

  function ensureDirectory(): void {
    if (!directory.exists) directory.create({ idempotent: true, intermediates: true });
  }

  async function readValidated(file: File): Promise<Note[]> {
    const parsed: unknown = JSON.parse(await file.text());
    const normalized = normalizeStoredNotes(parsed);
    if (!Array.isArray(parsed) || normalized.length !== parsed.length) throw new Error();
    return normalized;
  }

  function removeTemporaryFile(): void {
    try {
      if (temporaryFile.exists) temporaryFile.delete();
    } catch {
      // A stale temporary file is handled on the next initialization.
    }
  }

  function removeBackupFile(): void {
    try {
      if (backupFile.exists) backupFile.delete();
    } catch {
      // A stale backup is removed again after the primary file is validated.
    }
  }

  function removeRecoveryFiles(): void {
    removeTemporaryFile();
    removeBackupFile();
  }

  async function restoreFrom(source: File): Promise<void> {
    await source.copy(notesFile, { overwrite: true });
    await readValidated(notesFile);
  }

  async function writeSafely(notes: Note[]): Promise<void> {
    ensureDirectory();
    const ordered = sortNotes(notes);
    let original: Note[] | null = null;
    let backupReady = false;
    let temporaryVerified = false;
    let attemptedPrimaryWrite = false;

    try {
      temporaryFile.create({ intermediates: true, overwrite: true });
      temporaryFile.write(JSON.stringify(ordered, null, 2));
      const verified = await readValidated(temporaryFile);
      if (JSON.stringify(verified) !== JSON.stringify(ordered)) throw new Error();
      temporaryVerified = true;

      if (notesFile.exists) {
        original = await readValidated(notesFile);
        await notesFile.copy(backupFile, { overwrite: true });
        await readValidated(backupFile);
        backupReady = true;
      }

      attemptedPrimaryWrite = true;
      await temporaryFile.copy(notesFile, { overwrite: true });
      const saved = await readValidated(notesFile);
      if (JSON.stringify(saved) !== JSON.stringify(ordered)) throw new Error();
      removeRecoveryFiles();
    } catch {
      let previousPreserved = false;
      if (!attemptedPrimaryWrite && notesFile.exists) {
        try {
          await readValidated(notesFile);
          previousPreserved = true;
        } catch {
          // Continue with the verified transaction backup when available.
        }
      }
      if (original) {
        try {
          if (!attemptedPrimaryWrite) {
            await readValidated(notesFile);
            previousPreserved = true;
          } else {
            const current = await readValidated(notesFile);
            previousPreserved = JSON.stringify(current) === JSON.stringify(original);
          }
        } catch {
          // Restore from the verified backup below.
        }
      }

      if (!previousPreserved && original && backupReady && backupFile.exists) {
        try {
          await restoreFrom(backupFile);
          const restored = await readValidated(notesFile);
          previousPreserved = JSON.stringify(restored) === JSON.stringify(original);
        } catch {
          // Keep both recovery files for the next initialization attempt.
        }
      }

      if (previousPreserved) removeRecoveryFiles();
      else if (!temporaryVerified) removeTemporaryFile();
      const recoveryAvailable = temporaryFile.exists || backupFile.exists;
      throw new Error(
        previousPreserved
          ? 'Не удалось сохранить JSON-файл. Предыдущая версия успешно восстановлена.'
          : recoveryAvailable
            ? 'Не удалось сохранить JSON-файл. Временная или резервная копия сохранена для восстановления.'
            : 'Не удалось подготовить JSON-файл. Сохранённые данные не были изменены.',
      );
    }
  }

  async function initialize(): Promise<void> {
    ensureDirectory();

    if (notesFile.exists) {
      try {
        await readValidated(notesFile);
        removeRecoveryFiles();
        return;
      } catch {
        // Recover below from the complete temporary or backup copy.
      }
    }

    if (temporaryFile.exists) {
      try {
        await readValidated(temporaryFile);
        await restoreFrom(temporaryFile);
        removeRecoveryFiles();
        return;
      } catch {
        // Fall through to the last known good backup.
      }
    }

    if (backupFile.exists) {
      try {
        await readValidated(backupFile);
        await restoreFrom(backupFile);
        removeRecoveryFiles();
        return;
      } catch {
        throw new Error('JSON-хранилище повреждено: автоматическое восстановление не удалось.');
      }
    }

    if (notesFile.exists || temporaryFile.exists) {
      throw new Error('JSON-хранилище повреждено и не содержит пригодной резервной копии.');
    }

    await writeSafely([]);
  }

  async function getAll(): Promise<Note[]> {
    await initialize();
    try {
      return await readValidated(notesFile);
    } catch {
      throw new Error('JSON-файл заметок повреждён и не был изменён.');
    }
  }

  async function replaceAll(notes: Note[]): Promise<void> {
    await initialize();
    await writeSafely(notes);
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
