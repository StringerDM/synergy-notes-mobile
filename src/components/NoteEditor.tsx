import { Ionicons } from '@expo/vector-icons';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { NoteDraft, NoteField, NoteValidationErrors } from '../domain/note';
import { colors, layout } from '../theme';

interface NoteEditorProps {
  visible: boolean;
  editing: boolean;
  draft: NoteDraft;
  errors: NoteValidationErrors;
  saving: boolean;
  onChange: (field: NoteField, value: string) => void;
  onClose: () => void;
  onSave: () => void;
}

export function NoteEditor({
  visible,
  editing,
  draft,
  errors,
  saving,
  onChange,
  onClose,
  onSave,
}: NoteEditorProps) {
  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          disabled={saving}
          accessibilityLabel="Закрыть редактор"
          accessibilityState={{ disabled: saving }}
        />
        <View style={styles.dialog} accessibilityViewIsModal>
          <View style={styles.header}>
            <View style={styles.headerIcon}>
              <Ionicons name={editing ? 'create-outline' : 'add'} size={22} color={colors.paper} />
            </View>
            <View style={styles.headerText}>
              <Text style={styles.eyebrow}>{editing ? 'РЕДАКТИРОВАНИЕ' : 'НОВАЯ ЗАПИСЬ'}</Text>
              <Text style={styles.title}>{editing ? 'Изменить заметку' : 'Создать заметку'}</Text>
            </View>
            <Pressable
              testID="editor-close"
              accessibilityRole="button"
              accessibilityLabel="Закрыть"
              onPress={onClose}
              disabled={saving}
              accessibilityState={{ disabled: saving }}
              style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
            >
              <Ionicons name="close" size={22} color={colors.inkMuted} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.form}
            keyboardShouldPersistTaps="handled"
          >
            <Field
              testID="editor-title"
              label="Заголовок"
              placeholder="Например, еженедельное совещание"
              value={draft.title}
              error={errors.title}
              onChangeText={(value) => onChange('title', value)}
              maxLength={120}
              autoFocus
            />

            <View style={styles.row}>
              <View style={styles.rowField}>
                <Field
                  testID="editor-date"
                  label="Дата"
                  placeholder="ГГГГ-ММ-ДД"
                  value={draft.date}
                  error={errors.date}
                  onChangeText={(value) => onChange('date', value)}
                  maxLength={10}
                />
              </View>
              <View style={styles.rowField}>
                <Field
                  testID="editor-time"
                  label="Время"
                  placeholder="ЧЧ:ММ"
                  value={draft.time}
                  error={errors.time}
                  onChangeText={(value) => onChange('time', value)}
                  maxLength={5}
                />
              </View>
            </View>

            <Field
              testID="editor-content"
              label="Содержание"
              placeholder="Решения, вопросы, задачи и следующие шаги"
              value={draft.content}
              error={errors.content}
              onChangeText={(value) => onChange('content', value)}
              maxLength={10_000}
              multiline
            />

            <View style={styles.hint}>
              <Ionicons name="information-circle-outline" size={18} color={colors.navySoft} />
              <Text style={styles.hintText}>
                Заметка сохранится только в выбранном локальном хранилище.
              </Text>
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <Pressable
              testID="editor-cancel"
              accessibilityRole="button"
              onPress={onClose}
              disabled={saving}
              style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
            >
              <Text style={styles.secondaryButtonText}>Отмена</Text>
            </Pressable>
            <Pressable
              testID="editor-save"
              accessibilityRole="button"
              onPress={onSave}
              disabled={saving}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && styles.primaryPressed,
                saving && styles.disabled,
              ]}
            >
              <Ionicons name="checkmark" size={19} color={colors.paper} />
              <Text style={styles.primaryButtonText}>{saving ? 'Сохранение…' : 'Сохранить'}</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

interface FieldProps {
  testID: string;
  label: string;
  placeholder: string;
  value: string;
  error?: string;
  onChangeText: (value: string) => void;
  maxLength: number;
  multiline?: boolean;
  autoFocus?: boolean;
}

function Field({ label, error, multiline, ...inputProps }: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...inputProps}
        accessibilityLabel={label}
        placeholderTextColor={colors.inkMuted}
        selectionColor={colors.red}
        style={[styles.input, multiline && styles.textarea, error && styles.inputError]}
        textAlignVertical={multiline ? 'top' : 'center'}
        multiline={multiline}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(12, 20, 38, 0.62)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  dialog: {
    width: '100%',
    maxWidth: 650,
    maxHeight: '92%',
    borderRadius: 22,
    backgroundColor: colors.paper,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.24,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 14 },
    elevation: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 17,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  headerIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: { flex: 1 },
  eyebrow: { color: colors.red, fontSize: 10, letterSpacing: 1.1, fontWeight: '900' },
  title: { color: colors.ink, fontSize: 20, fontWeight: '900', marginTop: 2 },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.canvas,
  },
  scroll: { flexGrow: 0 },
  form: { padding: 20, gap: 16 },
  field: { gap: 6 },
  label: { color: colors.ink, fontSize: 12, fontWeight: '800' },
  input: {
    minHeight: 48,
    borderRadius: layout.radiusSmall,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.panel,
    paddingHorizontal: 13,
    color: colors.ink,
    fontSize: 14,
  },
  textarea: { minHeight: 132, paddingTop: 13, paddingBottom: 13 },
  inputError: { borderColor: colors.red, backgroundColor: '#FFF9FA' },
  error: { color: colors.redDark, fontSize: 11, fontWeight: '600' },
  row: { flexDirection: 'row', gap: 12 },
  rowField: { flex: 1 },
  hint: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
    backgroundColor: '#EDF2FA',
    borderRadius: 12,
  },
  hintText: { color: colors.navySoft, fontSize: 12, lineHeight: 17, flex: 1 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    padding: 17,
    borderTopColor: colors.line,
    borderTopWidth: 1,
    backgroundColor: colors.panel,
  },
  secondaryButton: {
    minHeight: 44,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.paper,
  },
  secondaryButtonText: { color: colors.inkMuted, fontSize: 13, fontWeight: '800' },
  primaryButton: {
    minHeight: 44,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: colors.red,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  primaryButtonText: { color: colors.paper, fontSize: 13, fontWeight: '900' },
  primaryPressed: { backgroundColor: colors.redDark },
  pressed: { opacity: 0.68 },
  disabled: { opacity: 0.55 },
});
