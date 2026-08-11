import { Note } from '../domain/note';
import { NotesStorage } from './NotesStorage';
import { StorageCoordinator } from './StorageCoordinator';

function note(id: string, title = id): Note {
  return {
    id,
    title,
    date: '2026-08-11',
    time: '10:00',
    content: `Содержание ${title}`,
    createdAt: '2026-08-11T08:00:00.000Z',
    updatedAt: '2026-08-11T08:00:00.000Z',
  };
}

function memoryStorage(initial: Note[] = []): NotesStorage {
  let values = [...initial];
  return {
    initialize: jest.fn(async () => undefined),
    async getAll() {
      return [...values];
    },
    async save(value) {
      values = values.filter((item) => item.id !== value.id);
      values.push(value);
    },
    async remove(id) {
      values = values.filter((item) => item.id !== id);
    },
    async replaceAll(next) {
      values = [...next];
    },
    async clear() {
      values = [];
    },
  };
}

describe('StorageCoordinator', () => {
  test('initializes both adapters', async () => {
    const sqlite = memoryStorage();
    const json = memoryStorage();
    const coordinator = new StorageCoordinator({ sqlite, json });
    await coordinator.initialize();
    expect(sqlite.initialize).toHaveBeenCalledTimes(1);
    expect(json.initialize).toHaveBeenCalledTimes(1);
  });

  test('saves and lists a note in the selected mode', async () => {
    const coordinator = new StorageCoordinator({ sqlite: memoryStorage(), json: memoryStorage() });
    await coordinator.save('sqlite', note('n1'));
    expect(await coordinator.list('sqlite')).toEqual([note('n1')]);
    expect(await coordinator.list('json')).toEqual([]);
  });

  test('updates an existing note instead of duplicating it', async () => {
    const coordinator = new StorageCoordinator({ sqlite: memoryStorage(), json: memoryStorage() });
    await coordinator.save('sqlite', note('n1', 'Первая версия'));
    await coordinator.save('sqlite', note('n1', 'Новая версия'));
    expect(await coordinator.list('sqlite')).toEqual([note('n1', 'Новая версия')]);
  });

  test('removes and clears notes', async () => {
    const coordinator = new StorageCoordinator({
      sqlite: memoryStorage([note('n1'), note('n2')]),
      json: memoryStorage(),
    });
    await coordinator.remove('sqlite', 'n1');
    expect((await coordinator.list('sqlite')).map((item) => item.id)).toEqual(['n2']);
    await coordinator.clear('sqlite');
    expect(await coordinator.list('sqlite')).toEqual([]);
  });

  test('adds demo notes without duplicating existing ids', async () => {
    const coordinator = new StorageCoordinator({
      sqlite: memoryStorage([note('demo-1', 'Старая')]),
      json: memoryStorage(),
    });
    const count = await coordinator.addDemo('sqlite', [note('demo-1', 'Новая'), note('demo-2')]);
    expect(count).toBe(2);
    expect((await coordinator.list('sqlite')).find((item) => item.id === 'demo-1')?.title).toBe('Старая');
  });

  test('transfers and merges modes while preserving source', async () => {
    const coordinator = new StorageCoordinator({
      sqlite: memoryStorage([note('n1', 'Из SQLite'), note('n2')]),
      json: memoryStorage([note('n1', 'Старый JSON'), note('n3')]),
    });
    const result = await coordinator.transfer('sqlite', 'json');
    expect(result).toEqual({ sourceCount: 2, targetBefore: 2, targetAfter: 3 });
    expect((await coordinator.list('json')).find((item) => item.id === 'n1')?.title).toBe('Из SQLite');
    expect(await coordinator.list('sqlite')).toHaveLength(2);
  });

  test('rejects a transfer to the same mode', async () => {
    const coordinator = new StorageCoordinator({ sqlite: memoryStorage(), json: memoryStorage() });
    await expect(coordinator.transfer('sqlite', 'sqlite')).rejects.toThrow(
      'Режимы источника и назначения должны различаться',
    );
  });

  test('keeps a newer target edit during a repeated transfer', async () => {
    const source = { ...note('n1', 'Старая версия'), updatedAt: '2026-08-11T08:00:00.000Z' };
    const target = { ...note('n1', 'Новая версия'), updatedAt: '2026-08-11T09:00:00.000Z' };
    const coordinator = new StorageCoordinator({
      sqlite: memoryStorage([source]),
      json: memoryStorage([target]),
    });

    await coordinator.transfer('sqlite', 'json');

    expect((await coordinator.list('json')).find((item) => item.id === 'n1')?.title).toBe('Новая версия');
  });
});
