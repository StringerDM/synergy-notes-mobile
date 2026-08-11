import { Note, NoteDraft, NoteValidationErrors } from './note';

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_PATTERN = /^(\d{2}):(\d{2})$/;

export function getCurrentDateTime(now = new Date()): Pick<NoteDraft, 'date' | 'time'> {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');

  return {
    date: `${year}-${month}-${day}`,
    time: `${hours}:${minutes}`,
  };
}

export function createEmptyDraft(now = new Date()): NoteDraft {
  const current = getCurrentDateTime(now);
  return { title: '', content: '', ...current };
}

export function isValidDate(value: string): boolean {
  const match = DATE_PATTERN.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const candidate = new Date(Date.UTC(year, month - 1, day));

  return (
    candidate.getUTCFullYear() === year &&
    candidate.getUTCMonth() === month - 1 &&
    candidate.getUTCDate() === day
  );
}

export function isValidTime(value: string): boolean {
  const match = TIME_PATTERN.exec(value);
  if (!match) return false;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59;
}

export function validateDraft(draft: NoteDraft): NoteValidationErrors {
  const errors: NoteValidationErrors = {};
  const title = draft.title.trim();
  const content = draft.content.trim();

  if (!title) errors.title = 'Укажите заголовок заметки';
  else if (title.length > 120) errors.title = 'Не более 120 символов';

  if (!isValidDate(draft.date.trim())) errors.date = 'Формат даты: ГГГГ-ММ-ДД';
  if (!isValidTime(draft.time.trim())) errors.time = 'Формат времени: ЧЧ:ММ';

  if (!content) errors.content = 'Добавьте текст заметки';
  else if (content.length > 10_000) errors.content = 'Не более 10 000 символов';

  return errors;
}

function makeId(): string {
  return `note-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function buildNote(draft: NoteDraft, existing?: Note, now = new Date()): Note {
  const timestamp = now.toISOString();
  return {
    id: existing?.id ?? makeId(),
    title: draft.title.trim(),
    date: draft.date.trim(),
    time: draft.time.trim(),
    content: draft.content.trim(),
    createdAt: existing?.createdAt ?? timestamp,
    updatedAt: timestamp,
  };
}

export function compareNotes(left: Note, right: Note): number {
  const eventOrder = `${right.date}T${right.time}`.localeCompare(`${left.date}T${left.time}`);
  return eventOrder || right.updatedAt.localeCompare(left.updatedAt);
}

export function sortNotes(notes: Note[]): Note[] {
  return [...notes].sort(compareNotes);
}

export function formatRuDate(value: string): string {
  const match = DATE_PATTERN.exec(value);
  return match ? `${match[3]}.${match[2]}.${match[1]}` : value;
}

function normalizeSearch(value: string): string {
  return value.toLocaleLowerCase('ru-RU').replace(/\s+/g, ' ').trim();
}

export function filterNotes(notes: Note[], rawQuery: string): Note[] {
  const query = normalizeSearch(rawQuery);
  if (!query) return sortNotes(notes);

  return sortNotes(
    notes.filter((note) => {
      const haystack = normalizeSearch(
        [note.title, note.content, note.date, formatRuDate(note.date), note.time].join(' '),
      );
      return haystack.includes(query);
    }),
  );
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function isNote(value: unknown): value is Note {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<Note>;
  return (
    isNonEmptyString(candidate.id) &&
    isNonEmptyString(candidate.title) &&
    isValidDate(candidate.date ?? '') &&
    isValidTime(candidate.time ?? '') &&
    isNonEmptyString(candidate.content) &&
    isNonEmptyString(candidate.createdAt) &&
    isNonEmptyString(candidate.updatedAt)
  );
}

export function normalizeStoredNotes(value: unknown): Note[] {
  if (!Array.isArray(value)) return [];
  const byId = new Map<string, Note>();
  value.filter(isNote).forEach((note) => {
    const existing = byId.get(note.id);
    if (!existing || note.updatedAt >= existing.updatedAt) byId.set(note.id, note);
  });
  return sortNotes([...byId.values()]);
}

export function mergeNotes(current: Note[], incoming: Note[]): Note[] {
  const byId = new Map(current.map((note) => [note.id, note]));
  incoming.forEach((note) => {
    const existing = byId.get(note.id);
    if (!existing || note.updatedAt >= existing.updatedAt) byId.set(note.id, note);
  });
  return sortNotes([...byId.values()]);
}
