import { Note } from '../domain/note';
import { createBrowserStorage } from './browserStorage';

function note(): Note {
  return {
    id: 'browser-note',
    title: 'Проверка браузера',
    date: '2026-08-11',
    time: '12:00',
    content: 'Локальное содержание',
    createdAt: '2026-08-11T09:00:00.000Z',
    updatedAt: '2026-08-11T09:00:00.000Z',
  };
}

function installStorage(initial: Record<string, string> = {}, failWrites = false): Map<string, string> {
  const values = new Map(Object.entries(initial));
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (failWrites) throw new Error('Quota exceeded');
      values.set(key, value);
    },
    removeItem: (key: string) => values.delete(key),
    clear: () => values.clear(),
    key: (index: number) => [...values.keys()][index] ?? null,
    get length() {
      return values.size;
    },
  } as Storage;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  return values;
}

describe('browser storage', () => {
  afterEach(() => {
    Reflect.deleteProperty(globalThis, 'localStorage');
  });

  test('persists and restores notes', async () => {
    installStorage();
    const storage = createBrowserStorage('notes:test');
    await storage.initialize();
    await storage.save(note());
    expect(await storage.getAll()).toEqual([note()]);
  });

  test('reports a quota/write failure instead of claiming success', async () => {
    installStorage({}, true);
    const storage = createBrowserStorage('notes:full');
    await expect(storage.initialize()).rejects.toThrow('Не удалось сохранить заметки');
  });

  test('reports corrupted data without replacing it', async () => {
    const values = installStorage({ 'notes:broken': '{invalid-json' });
    const storage = createBrowserStorage('notes:broken');
    await expect(storage.getAll()).rejects.toThrow('повреждённые данные');
    expect(values.get('notes:broken')).toBe('{invalid-json');
  });
});
