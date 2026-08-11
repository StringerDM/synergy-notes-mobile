import { Note, NoteDraft } from './note';
import {
  buildNote,
  createEmptyDraft,
  filterNotes,
  formatRuDate,
  getCurrentDateTime,
  isValidDate,
  isValidTime,
  mergeNotes,
  normalizeStoredNotes,
  sortNotes,
  validateDraft,
} from './noteUtils';

const now = new Date(2026, 7, 11, 12, 34, 56);

function note(overrides: Partial<Note> = {}): Note {
  return {
    id: 'n1',
    title: 'Планёрка отдела',
    date: '2026-08-12',
    time: '10:30',
    content: 'Обсудить сроки и ответственных',
    createdAt: '2026-08-10T10:00:00.000Z',
    updatedAt: '2026-08-10T10:00:00.000Z',
    ...overrides,
  };
}

describe('note utilities', () => {
  test('formats current date and time', () => {
    expect(getCurrentDateTime(now)).toEqual({ date: '2026-08-11', time: '12:34' });
    expect(createEmptyDraft(now)).toEqual({ title: '', content: '', date: '2026-08-11', time: '12:34' });
  });

  test('accepts real ISO dates including leap day', () => {
    expect(isValidDate('2024-02-29')).toBe(true);
    expect(isValidDate('2026-08-11')).toBe(true);
  });

  test('rejects impossible and incorrectly formatted dates', () => {
    expect(isValidDate('2025-02-29')).toBe(false);
    expect(isValidDate('2026-13-01')).toBe(false);
    expect(isValidDate('11.08.2026')).toBe(false);
  });

  test('validates 24-hour time', () => {
    expect(isValidTime('00:00')).toBe(true);
    expect(isValidTime('23:59')).toBe(true);
    expect(isValidTime('24:00')).toBe(false);
    expect(isValidTime('9:30')).toBe(false);
  });

  test('reports all missing draft fields', () => {
    const draft: NoteDraft = { title: ' ', date: '2026-02-30', time: '30:00', content: '' };
    expect(validateDraft(draft)).toEqual({
      title: 'Укажите заголовок заметки',
      date: 'Формат даты: ГГГГ-ММ-ДД',
      time: 'Формат времени: ЧЧ:ММ',
      content: 'Добавьте текст заметки',
    });
  });

  test('accepts a complete draft', () => {
    const draft: NoteDraft = {
      title: 'Встреча с заказчиком',
      date: '2026-08-14',
      time: '15:00',
      content: 'Согласовать следующий этап',
    };
    expect(validateDraft(draft)).toEqual({});
  });

  test('builds a new normalized note', () => {
    const result = buildNote(
      { title: '  Встреча  ', date: '2026-08-14', time: '15:00', content: '  Текст  ' },
      undefined,
      now,
    );
    expect(result.title).toBe('Встреча');
    expect(result.content).toBe('Текст');
    expect(result.createdAt).toBe(now.toISOString());
    expect(result.updatedAt).toBe(now.toISOString());
    expect(result.id).toMatch(/^note-/);
  });

  test('preserves identity and creation time when editing', () => {
    const original = note();
    const result = buildNote(
      { title: 'Обновлено', date: original.date, time: original.time, content: original.content },
      original,
      now,
    );
    expect(result.id).toBe(original.id);
    expect(result.createdAt).toBe(original.createdAt);
    expect(result.updatedAt).toBe(now.toISOString());
  });

  test('sorts notes by event date and time descending', () => {
    const values = [
      note({ id: 'early', date: '2026-08-10', time: '09:00' }),
      note({ id: 'late', date: '2026-08-12', time: '18:00' }),
      note({ id: 'middle', date: '2026-08-12', time: '10:00' }),
    ];
    expect(sortNotes(values).map((item) => item.id)).toEqual(['late', 'middle', 'early']);
  });

  test.each([
    ['планёрка', 'n1'],
    ['ОТВЕТСТВЕННЫХ', 'n1'],
    ['12.08.2026', 'n1'],
    ['10:30', 'n1'],
  ])('finds a note by query %s', (query, expectedId) => {
    expect(filterNotes([note()], query).map((item) => item.id)).toEqual([expectedId]);
  });

  test('returns an empty search result for an unrelated query', () => {
    expect(filterNotes([note()], 'конференция')).toEqual([]);
  });

  test('normalizes stored arrays and removes duplicate ids', () => {
    const older = note({ title: 'Старый вариант' });
    const newer = note({ title: 'Новый вариант', updatedAt: '2026-08-11T10:00:00.000Z' });
    expect(normalizeStoredNotes([older, null, { bad: true }, newer])).toEqual([newer]);
  });

  test('merges incoming notes by id', () => {
    const current = [note(), note({ id: 'n2', title: 'Вторая' })];
    const incoming = [note({ title: 'Обновлённая' }), note({ id: 'n3', title: 'Третья' })];
    const result = mergeNotes(current, incoming);
    expect(result).toHaveLength(3);
    expect(result.find((item) => item.id === 'n1')?.title).toBe('Обновлённая');
  });

  test('keeps the most recently edited note when modes are merged', () => {
    const current = [note({ title: 'Новая', updatedAt: '2026-08-11T11:00:00.000Z' })];
    const incoming = [note({ title: 'Старая', updatedAt: '2026-08-11T10:00:00.000Z' })];
    expect(mergeNotes(current, incoming)[0]?.title).toBe('Новая');
  });

  test('formats a date for Russian display', () => {
    expect(formatRuDate('2026-08-11')).toBe('11.08.2026');
  });
});
