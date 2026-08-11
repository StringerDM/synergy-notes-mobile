import { Note, StorageMode } from '../domain/note';
import { mergeNotes, sortNotes } from '../domain/noteUtils';
import { NotesStorage } from './NotesStorage';

export interface TransferResult {
  sourceCount: number;
  targetBefore: number;
  targetAfter: number;
}

export class StorageCoordinator {
  constructor(private readonly adapters: Record<StorageMode, NotesStorage>) {}

  async initialize(): Promise<void> {
    await Promise.all(Object.values(this.adapters).map((storage) => storage.initialize()));
  }

  list(mode: StorageMode): Promise<Note[]> {
    return this.adapters[mode].getAll();
  }

  async save(mode: StorageMode, note: Note): Promise<void> {
    await this.adapters[mode].save(note);
  }

  async remove(mode: StorageMode, id: string): Promise<void> {
    await this.adapters[mode].remove(id);
  }

  async clear(mode: StorageMode): Promise<void> {
    await this.adapters[mode].clear();
  }

  async addDemo(mode: StorageMode, demoNotes: Note[]): Promise<number> {
    const current = await this.list(mode);
    const existingIds = new Set(current.map((note) => note.id));
    const merged = sortNotes([
      ...current,
      ...demoNotes.filter((note) => !existingIds.has(note.id)),
    ]);
    await this.adapters[mode].replaceAll(merged);
    return merged.length;
  }

  async transfer(source: StorageMode, target: StorageMode): Promise<TransferResult> {
    if (source === target) throw new Error('Режимы источника и назначения должны различаться');
    const [sourceNotes, targetNotes] = await Promise.all([this.list(source), this.list(target)]);
    const merged = mergeNotes(targetNotes, sourceNotes);
    await this.adapters[target].replaceAll(merged);
    return {
      sourceCount: sourceNotes.length,
      targetBefore: targetNotes.length,
      targetAfter: merged.length,
    };
  }
}
