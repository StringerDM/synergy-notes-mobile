import { Note } from '../domain/note';

export interface NotesStorage {
  initialize(): Promise<void>;
  getAll(): Promise<Note[]>;
  save(note: Note): Promise<void>;
  remove(id: string): Promise<void>;
  replaceAll(notes: Note[]): Promise<void>;
  clear(): Promise<void>;
}
