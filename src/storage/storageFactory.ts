import { StorageMode } from '../domain/note';
import { createFileStorage } from './fileStorage';
import { NotesStorage } from './NotesStorage';
import { createSQLiteStorage } from './sqliteStorage';

export function createStorageMap(): Record<StorageMode, NotesStorage> {
  return {
    sqlite: createSQLiteStorage(),
    json: createFileStorage(),
  };
}
