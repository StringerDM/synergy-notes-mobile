export type StorageMode = 'sqlite' | 'json';

export interface Note {
  id: string;
  title: string;
  date: string;
  time: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface NoteDraft {
  title: string;
  date: string;
  time: string;
  content: string;
}

export type NoteField = keyof NoteDraft;
export type NoteValidationErrors = Partial<Record<NoteField, string>>;

export const STORAGE_MODE_LABELS: Record<StorageMode, string> = {
  sqlite: 'SQLite',
  json: 'JSON-файлы',
};
