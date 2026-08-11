import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { ConfirmDialog } from './src/components/ConfirmDialog';
import { NoteCard } from './src/components/NoteCard';
import { NoteEditor } from './src/components/NoteEditor';
import { Snackbar } from './src/components/Snackbar';
import { StoragePanel } from './src/components/StoragePanel';
import { createDemoNotes } from './src/domain/demoNotes';
import {
  Note,
  NoteDraft,
  NoteField,
  NoteValidationErrors,
  StorageMode,
  STORAGE_MODE_LABELS,
} from './src/domain/note';
import {
  buildNote,
  createEmptyDraft,
  filterNotes,
  validateDraft,
} from './src/domain/noteUtils';
import { StorageCoordinator } from './src/storage/StorageCoordinator';
import { createStorageMap } from './src/storage/storageFactory';
import { colors, layout } from './src/theme';

type ConfirmState =
  | { kind: 'delete'; note: Note }
  | { kind: 'transfer' }
  | { kind: 'clear' }
  | { kind: 'discard' }
  | null;

interface DeletedNote {
  note: Note;
  mode: StorageMode;
}

const coordinator = new StorageCoordinator(createStorageMap());

export default function App() {
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const compact = width < 620;

  const [mode, setMode] = useState<StorageMode>('sqlite');
  const [notes, setNotes] = useState<Note[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);

  const [editorVisible, setEditorVisible] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [draft, setDraft] = useState<NoteDraft>(() => createEmptyDraft());
  const [editorBaseline, setEditorBaseline] = useState<NoteDraft | null>(null);
  const [validationErrors, setValidationErrors] = useState<NoteValidationErrors>({});

  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [deleted, setDeleted] = useState<DeletedNote | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const visibleNotes = useMemo(() => filterNotes(notes, query), [notes, query]);

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        await coordinator.initialize();
        const initial = await coordinator.list('sqlite');
        if (active) setNotes(initial);
      } catch (reason) {
        if (active) setError(getErrorMessage(reason));
      } finally {
        if (active) setLoading(false);
      }
    }

    void initialize();
    return () => {
      active = false;
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  async function refresh(selectedMode = mode): Promise<void> {
    setNotes(await coordinator.list(selectedMode));
  }

  function notify(message: string, keepForUndo = false): void {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    if (!keepForUndo) setDeleted(null);
    setToast(message);
    toastTimer.current = setTimeout(
      () => {
        setToast(null);
        if (keepForUndo) setDeleted(null);
      },
      keepForUndo ? 8_000 : 4_500,
    );
  }

  async function runTask(task: () => Promise<void>): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      await task();
    } catch (reason) {
      setError(getErrorMessage(reason));
    } finally {
      setBusy(false);
    }
  }

  function openCreate(): void {
    const nextDraft = createEmptyDraft();
    setEditingNote(null);
    setDraft(nextDraft);
    setEditorBaseline(nextDraft);
    setValidationErrors({});
    setEditorVisible(true);
  }

  function openEdit(note: Note): void {
    const nextDraft = { title: note.title, date: note.date, time: note.time, content: note.content };
    setEditingNote(note);
    setDraft(nextDraft);
    setEditorBaseline(nextDraft);
    setValidationErrors({});
    setEditorVisible(true);
  }

  function closeEditor(): void {
    if (busy) return;
    setEditorVisible(false);
    setEditorBaseline(null);
    setValidationErrors({});
  }

  function requestCloseEditor(): void {
    if (busy) return;
    const changed =
      editorBaseline &&
      (Object.keys(draft) as NoteField[]).some((field) => draft[field] !== editorBaseline[field]);
    if (changed) {
      setConfirm({ kind: 'discard' });
      return;
    }
    closeEditor();
  }

  function updateDraft(field: NoteField, value: string): void {
    setDraft((current) => ({ ...current, [field]: value }));
    if (validationErrors[field]) {
      setValidationErrors((current) => ({ ...current, [field]: undefined }));
    }
  }

  async function saveDraft(): Promise<void> {
    const errors = validateDraft(draft);
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    await runTask(async () => {
      const note = buildNote(draft, editingNote ?? undefined);
      await coordinator.save(mode, note);
      await refresh(mode);
      setEditorVisible(false);
      setEditingNote(null);
      setEditorBaseline(null);
      setValidationErrors({});
      notify(editingNote ? 'Изменения сохранены' : 'Заметка создана');
    });
  }

  async function changeMode(nextMode: StorageMode): Promise<void> {
    if (nextMode === mode || busy) return;
    await runTask(async () => {
      const next = await coordinator.list(nextMode);
      setMode(nextMode);
      setNotes(next);
      setQuery('');
      if (!wide) setMobilePanelOpen(false);
    });
  }

  async function addDemo(): Promise<void> {
    await runTask(async () => {
      await coordinator.addDemo(mode, createDemoNotes());
      await refresh(mode);
      notify('Демонстрационные заметки добавлены');
    });
  }

  async function executeConfirmation(): Promise<void> {
    if (!confirm) return;

    if (confirm.kind === 'discard') {
      setConfirm(null);
      closeEditor();
      return;
    }

    await runTask(async () => {
      if (confirm.kind === 'delete') {
        const note = confirm.note;
        await coordinator.remove(mode, note.id);
        setDeleted({ note, mode });
        await refresh(mode);
        setConfirm(null);
        notify('Заметка удалена', true);
        return;
      }

      if (confirm.kind === 'clear') {
        await coordinator.clear(mode);
        await refresh(mode);
        setConfirm(null);
        notify(`${STORAGE_MODE_LABELS[mode]} очищено`);
        return;
      }

      const target: StorageMode = mode === 'sqlite' ? 'json' : 'sqlite';
      const result = await coordinator.transfer(mode, target);
      const next = await coordinator.list(target);
      setMode(target);
      setNotes(next);
      setQuery('');
      setConfirm(null);
      if (!wide) setMobilePanelOpen(false);
      notify(`Перенесено: ${result.sourceCount}. В ${STORAGE_MODE_LABELS[target]}: ${result.targetAfter}`);
    });
  }

  async function undoDelete(): Promise<void> {
    if (!deleted) return;
    await runTask(async () => {
      await coordinator.save(deleted.mode, deleted.note);
      if (deleted.mode === mode) await refresh(mode);
      setDeleted(null);
      setToast(null);
      notify('Удаление отменено');
    });
  }

  const confirmationCopy = getConfirmationCopy(confirm, mode);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
        <StatusBar style="light" />
        <View style={styles.app}>
        <View style={styles.topbar}>
          <View style={styles.topbarInner}>
            <View style={styles.brandMark}>
              <Text style={styles.brandLetter}>S</Text>
            </View>
            <View style={styles.brandTextWrap}>
              <Text style={styles.brand}>SYNERGY NOTES</Text>
              {!compact ? <Text style={styles.brandCaption}>деловые записи без облака</Text> : null}
            </View>
            <View style={styles.offlineBadge}>
              <View style={styles.offlineDot} />
              <Text style={styles.offlineText}>OFFLINE</Text>
            </View>
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.hero}>
            <View style={styles.heroText}>
              <Text style={styles.heroEyebrow}>РАБОЧЕЕ ПРОСТРАНСТВО</Text>
              <Text style={styles.heroTitle}>Деловые заметки</Text>
              <Text style={styles.heroDescription}>
                Решения встреч, задачи и договорённости — локально на вашем устройстве.
              </Text>
            </View>
            <Pressable
              testID="add-note-button"
              accessibilityRole="button"
              onPress={openCreate}
              style={({ pressed }) => [styles.createButton, pressed && styles.createPressed]}
            >
              <Ionicons name="add" size={21} color={colors.paper} />
              <Text style={styles.createButtonText}>{compact ? 'Создать' : 'Новая заметка'}</Text>
            </Pressable>
          </View>

          {!wide ? (
            <Pressable
              testID="storage-panel-toggle"
              accessibilityRole="button"
              accessibilityState={{ expanded: mobilePanelOpen }}
              onPress={() => setMobilePanelOpen((current) => !current)}
              style={({ pressed }) => [styles.mobileStorageBar, pressed && styles.pressed]}
            >
              <View style={styles.mobileStorageLeft}>
                <Ionicons name="server-outline" size={18} color={colors.red} />
                <View>
                  <Text style={styles.mobileStorageLabel}>Хранилище</Text>
                  <Text style={styles.mobileStorageValue}>
                    {STORAGE_MODE_LABELS[mode]} · {notes.length} записей
                  </Text>
                </View>
              </View>
              <Ionicons
                name={mobilePanelOpen ? 'chevron-up' : 'options-outline'}
                size={20}
                color={colors.navySoft}
              />
            </Pressable>
          ) : null}

          <View style={[styles.workspace, wide ? styles.workspaceWide : styles.workspaceStack]}>
            {wide || mobilePanelOpen ? (
              <View style={wide ? styles.sidebar : styles.mobilePanel}>
                <StoragePanel
                  mode={mode}
                  count={notes.length}
                  busy={busy}
                  onChangeMode={(value) => void changeMode(value)}
                  onTransfer={() => setConfirm({ kind: 'transfer' })}
                  onAddDemo={() => void addDemo()}
                  onClear={() => setConfirm({ kind: 'clear' })}
                />
              </View>
            ) : null}

            <View style={styles.main}>
              <View style={styles.toolbar}>
                <View style={styles.searchWrap}>
                  <Ionicons name="search-outline" size={20} color={colors.inkMuted} />
                  <TextInput
                    testID="search-input"
                    accessibilityLabel="Поиск заметок"
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Поиск по словам, дате или времени"
                    placeholderTextColor={colors.inkMuted}
                    selectionColor={colors.red}
                    style={styles.searchInput}
                  />
                  {query ? (
                    <Pressable
                      testID="clear-search"
                      accessibilityRole="button"
                      accessibilityLabel="Очистить поиск"
                      onPress={() => setQuery('')}
                    style={({ pressed }) => [styles.clearSearch, pressed && styles.pressed]}
                    >
                      <Ionicons name="close-circle" size={20} color={colors.lineStrong} />
                    </Pressable>
                  ) : null}
                </View>
              </View>

              <View style={styles.listHeader}>
                <View>
                  <Text style={styles.listEyebrow}>{query ? 'РЕЗУЛЬТАТЫ ПОИСКА' : 'БЛИЖАЙШИЕ СОБЫТИЯ'}</Text>
                  <Text style={styles.listTitle}>{query ? `Найдено: ${visibleNotes.length}` : 'Мои заметки'}</Text>
                </View>
                <View style={styles.modeBadge}>
                  <Ionicons
                    name={mode === 'sqlite' ? 'grid-outline' : 'document-text-outline'}
                    size={14}
                    color={colors.navySoft}
                  />
                  <Text style={styles.modeBadgeText}>{STORAGE_MODE_LABELS[mode]}</Text>
                </View>
              </View>

              {error ? (
                <View style={styles.errorBanner}>
                  <Ionicons name="warning-outline" size={19} color={colors.redDark} />
                  <Text style={styles.errorBannerText}>{error}</Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setError(null)}
                    accessibilityLabel="Закрыть ошибку"
                    style={({ pressed }) => [styles.inlineClose, pressed && styles.pressed]}
                  >
                    <Ionicons name="close" size={18} color={colors.redDark} />
                  </Pressable>
                </View>
              ) : null}

              {loading ? (
                <View style={styles.loading}>
                  <ActivityIndicator color={colors.red} size="large" />
                  <Text style={styles.loadingText}>Подготавливаем локальное хранилище…</Text>
                </View>
              ) : visibleNotes.length ? (
                <View style={styles.cards}>
                  {visibleNotes.map((note) => (
                    <NoteCard
                      key={note.id}
                      note={note}
                      onEdit={openEdit}
                      onDelete={(value) => setConfirm({ kind: 'delete', note: value })}
                    />
                  ))}
                </View>
              ) : (
                <View style={styles.empty}>
                  <View style={styles.emptyIcon}>
                    <Ionicons name={query ? 'search-outline' : 'document-text-outline'} size={32} color={colors.red} />
                  </View>
                  <Text style={styles.emptyTitle}>{query ? 'Совпадений нет' : 'Заметок пока нет'}</Text>
                  <Text style={styles.emptyText}>
                    {query
                      ? 'Измените запрос или очистите строку поиска.'
                      : 'Создайте первую запись либо загрузите демонстрационные данные.'}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={query ? () => setQuery('') : openCreate}
                    style={({ pressed }) => [styles.emptyButton, pressed && styles.pressed]}
                  >
                    <Text style={styles.emptyButtonText}>{query ? 'Очистить поиск' : 'Создать заметку'}</Text>
                  </Pressable>
                </View>
              )}
            </View>
          </View>

          <View style={styles.pageFooter}>
            <Text style={styles.pageFooterText}>Учебный прототип · персональные данные вводить не требуется</Text>
          </View>
        </ScrollView>

        <NoteEditor
          visible={editorVisible}
          editing={Boolean(editingNote)}
          draft={draft}
          errors={validationErrors}
          saving={busy}
          onChange={updateDraft}
          onClose={requestCloseEditor}
          onSave={() => void saveDraft()}
        />

        <ConfirmDialog
          visible={Boolean(confirm)}
          title={confirmationCopy.title}
          message={confirmationCopy.message}
          confirmLabel={confirmationCopy.confirmLabel}
          danger={confirmationCopy.danger}
          busy={busy}
          onCancel={() => setConfirm(null)}
          onConfirm={() => void executeConfirmation()}
        />

        <Snackbar
          message={toast}
          actionLabel={deleted ? 'Отменить' : undefined}
          onAction={deleted ? () => void undoDelete() : undefined}
          onClose={() => {
            setToast(null);
            setDeleted(null);
          }}
        />
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function getErrorMessage(reason: unknown): string {
  return reason instanceof Error ? reason.message : 'Не удалось выполнить операцию. Повторите попытку.';
}

function getConfirmationCopy(confirm: ConfirmState, mode: StorageMode) {
  if (confirm?.kind === 'delete') {
    return {
      title: 'Удалить заметку?',
      message: `«${confirm.note.title}» будет удалена из ${STORAGE_MODE_LABELS[mode]}. Действие можно отменить сразу после удаления.`,
      confirmLabel: 'Удалить',
      danger: true,
    };
  }
  if (confirm?.kind === 'clear') {
    return {
      title: 'Очистить хранилище?',
      message: `Все заметки режима ${STORAGE_MODE_LABELS[mode]} будут удалены. Данные другого режима сохранятся.`,
      confirmLabel: 'Очистить',
      danger: true,
    };
  }
  if (confirm?.kind === 'discard') {
    return {
      title: 'Не сохранять изменения?',
      message: 'Внесённые в форму изменения будут потеряны. Сохранённые заметки не изменятся.',
      confirmLabel: 'Не сохранять',
      danger: true,
    };
  }
  const target = mode === 'sqlite' ? 'JSON-файлы' : 'SQLite';
  return {
    title: 'Перенести заметки?',
    message: `Записи будут скопированы из ${STORAGE_MODE_LABELS[mode]} в ${target}. Совпадающие идентификаторы обновятся, исходные данные останутся на месте.`,
    confirmLabel: 'Перенести',
    danger: false,
  };
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.navy },
  app: { flex: 1, backgroundColor: colors.canvas },
  topbar: { backgroundColor: colors.navy, minHeight: 68, justifyContent: 'center' },
  topbarInner: {
    width: '100%',
    maxWidth: layout.contentMax,
    alignSelf: 'center',
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandMark: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandLetter: { color: colors.paper, fontSize: 21, fontWeight: '900' },
  brandTextWrap: { marginLeft: 11, flex: 1 },
  brand: { color: colors.paper, fontSize: 14, fontWeight: '900', letterSpacing: 0.6 },
  brandCaption: { color: '#AAB4C9', fontSize: 10, marginTop: 2 },
  offlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.09)',
  },
  offlineDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#65D5A2' },
  offlineText: { color: '#D7DDEA', fontSize: 9, letterSpacing: 0.8, fontWeight: '900' },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 58 },
  hero: {
    width: '100%',
    maxWidth: layout.contentMax,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 27,
    paddingBottom: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  heroText: { flex: 1 },
  heroEyebrow: { color: colors.red, fontSize: 10, letterSpacing: 1.4, fontWeight: '900' },
  heroTitle: { color: colors.ink, fontSize: 30, lineHeight: 35, fontWeight: '900', marginTop: 4 },
  heroDescription: { color: colors.inkMuted, fontSize: 13, lineHeight: 19, marginTop: 7, maxWidth: 620 },
  createButton: {
    minHeight: 46,
    paddingHorizontal: 17,
    borderRadius: 13,
    backgroundColor: colors.red,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    shadowColor: colors.red,
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
  },
  createPressed: { backgroundColor: colors.redDark, transform: [{ scale: 0.985 }] },
  createButtonText: { color: colors.paper, fontSize: 13, fontWeight: '900' },
  mobileStorageBar: {
    marginHorizontal: 16,
    marginBottom: 14,
    minHeight: 58,
    paddingHorizontal: 15,
    borderRadius: 15,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  mobileStorageLeft: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  mobileStorageLabel: { color: colors.inkMuted, fontSize: 10, fontWeight: '700' },
  mobileStorageValue: { color: colors.ink, fontSize: 13, fontWeight: '800', marginTop: 1 },
  workspace: {
    width: '100%',
    maxWidth: layout.contentMax,
    alignSelf: 'center',
    paddingHorizontal: 20,
    alignItems: 'flex-start',
  },
  workspaceWide: { flexDirection: 'row', gap: 20 },
  workspaceStack: { gap: 14, paddingHorizontal: 16 },
  sidebar: { width: layout.sideWidth },
  mobilePanel: { width: '100%' },
  main: { flex: 1, width: '100%', minWidth: 0 },
  toolbar: { flexDirection: 'row', marginBottom: 18 },
  searchWrap: {
    flex: 1,
    minHeight: 50,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.paper,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 9,
  },
  searchInput: {
    flex: 1,
    color: colors.ink,
    fontSize: 14,
    paddingVertical: 0,
  },
  clearSearch: {
    width: 44,
    height: 44,
    marginRight: -9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 13,
  },
  listEyebrow: { color: colors.red, fontSize: 9, letterSpacing: 1.2, fontWeight: '900' },
  listTitle: { color: colors.ink, fontSize: 21, fontWeight: '900', marginTop: 2 },
  modeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#E9EDF5',
  },
  modeBadgeText: { color: colors.navySoft, fontSize: 10, fontWeight: '800' },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#F5C7CD',
    backgroundColor: colors.dangerSoft,
    padding: 12,
    marginBottom: 12,
  },
  errorBannerText: { flex: 1, color: colors.redDark, fontSize: 12, lineHeight: 17 },
  inlineClose: {
    width: 44,
    height: 44,
    marginVertical: -12,
    marginRight: -12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cards: { gap: 11 },
  loading: { minHeight: 300, alignItems: 'center', justifyContent: 'center', gap: 13 },
  loadingText: { color: colors.inkMuted, fontSize: 13 },
  empty: {
    minHeight: 330,
    borderRadius: layout.radius,
    borderWidth: 1,
    borderColor: colors.line,
    borderStyle: 'dashed',
    backgroundColor: colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 21,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { color: colors.ink, fontSize: 18, fontWeight: '900', marginTop: 15 },
  emptyText: { color: colors.inkMuted, fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 6, maxWidth: 360 },
  emptyButton: {
    marginTop: 16,
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: 11,
    backgroundColor: colors.navySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyButtonText: { color: colors.paper, fontSize: 12, fontWeight: '900' },
  pageFooter: {
    width: '100%',
    maxWidth: layout.contentMax,
    alignSelf: 'center',
    paddingHorizontal: 20,
    marginTop: 30,
  },
  pageFooterText: { color: colors.inkMuted, fontSize: 10, textAlign: 'center' },
  pressed: { opacity: 0.65 },
});
