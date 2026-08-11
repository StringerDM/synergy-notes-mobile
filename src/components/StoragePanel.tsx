import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { StorageMode, STORAGE_MODE_LABELS } from '../domain/note';
import { colors, layout } from '../theme';

interface StoragePanelProps {
  mode: StorageMode;
  count: number;
  busy: boolean;
  onChangeMode: (mode: StorageMode) => void;
  onTransfer: () => void;
  onAddDemo: () => void;
  onClear: () => void;
}

const modeDescriptions: Record<StorageMode, string> = {
  sqlite: 'Таблица notes в локальной базе устройства',
  json: 'Файл notes.json в каталоге приложения',
};

export function StoragePanel({
  mode,
  count,
  busy,
  onChangeMode,
  onTransfer,
  onAddDemo,
  onClear,
}: StoragePanelProps) {
  const target = mode === 'sqlite' ? 'JSON-файлы' : 'SQLite';

  return (
    <View style={styles.panel} accessibilityLabel="Управление хранилищем">
      <View style={styles.sectionHeader}>
        <View style={styles.sectionIcon}>
          <Ionicons name="server-outline" size={19} color={colors.red} />
        </View>
        <View style={styles.sectionTitleWrap}>
          <Text style={styles.eyebrow}>ХРАНИЛИЩЕ</Text>
          <Text style={styles.title}>Режим данных</Text>
        </View>
      </View>

      <View style={styles.segmented}>
        {(['sqlite', 'json'] as StorageMode[]).map((item) => {
          const active = item === mode;
          return (
            <Pressable
              key={item}
              testID={`storage-${item}`}
              accessibilityRole="button"
              accessibilityState={{ selected: active, disabled: busy }}
              disabled={busy}
              onPress={() => onChangeMode(item)}
              style={({ pressed }) => [
                styles.segment,
                active && styles.segmentActive,
                pressed && !active && styles.pressed,
              ]}
            >
              <Ionicons
                name={item === 'sqlite' ? 'grid-outline' : 'document-text-outline'}
                size={17}
                color={active ? colors.paper : colors.inkMuted}
              />
              <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                {STORAGE_MODE_LABELS[item]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.modeInfo}>
        <View style={styles.modeInfoTop}>
          <Text style={styles.modeName}>{STORAGE_MODE_LABELS[mode]}</Text>
          <View style={styles.counter}>
            <Text style={styles.counterText}>{count}</Text>
          </View>
        </View>
        <Text style={styles.modeDescription}>{modeDescriptions[mode]}</Text>
      </View>

      <View style={styles.actions}>
        <PanelButton
          testID="transfer-button"
          icon="swap-horizontal-outline"
          label={`Перенести в ${target}`}
          onPress={onTransfer}
          disabled={busy || count === 0}
        />
        <PanelButton
          testID="demo-button"
          icon="sparkles-outline"
          label="Добавить демо-заметки"
          onPress={onAddDemo}
          disabled={busy}
        />
        <PanelButton
          testID="clear-button"
          icon="trash-outline"
          label="Очистить режим"
          onPress={onClear}
          disabled={busy || count === 0}
          danger
        />
      </View>

      <View style={styles.note}>
        <Ionicons name="shield-checkmark-outline" size={18} color={colors.success} />
        <Text style={styles.noteText}>Данные остаются на устройстве и не отправляются в сеть.</Text>
      </View>
    </View>
  );
}

interface PanelButtonProps {
  testID: string;
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  disabled: boolean;
  onPress: () => void;
  danger?: boolean;
}

function PanelButton({ testID, icon, label, disabled, onPress, danger }: PanelButtonProps) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.action, pressed && styles.pressed, disabled && styles.disabled]}
    >
      <Ionicons name={icon} size={18} color={danger ? colors.red : colors.navySoft} />
      <Text style={[styles.actionText, danger && styles.dangerText]}>{label}</Text>
      <Ionicons name="chevron-forward" size={16} color={colors.lineStrong} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  panel: {
    width: '100%',
    backgroundColor: colors.paper,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: layout.radius,
    padding: 18,
    gap: 16,
    shadowColor: colors.ink,
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  sectionIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitleWrap: { flex: 1 },
  eyebrow: { color: colors.red, fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  title: { color: colors.ink, fontSize: 18, fontWeight: '800', marginTop: 2 },
  segmented: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 14,
    backgroundColor: colors.canvas,
    gap: 4,
  },
  segment: {
    flex: 1,
    minHeight: 43,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  segmentActive: { backgroundColor: colors.navySoft },
  segmentText: { color: colors.inkMuted, fontSize: 12, fontWeight: '700' },
  segmentTextActive: { color: colors.paper },
  modeInfo: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    padding: 13,
    backgroundColor: colors.panel,
  },
  modeInfoTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  modeName: { color: colors.ink, fontSize: 14, fontWeight: '800' },
  counter: {
    minWidth: 28,
    height: 24,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterText: { color: colors.success, fontSize: 12, fontWeight: '900' },
  modeDescription: { color: colors.inkMuted, fontSize: 12, lineHeight: 17, marginTop: 7 },
  actions: { borderTopWidth: 1, borderTopColor: colors.line },
  action: {
    minHeight: 45,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  actionText: { color: colors.navySoft, fontSize: 13, fontWeight: '700', flex: 1 },
  dangerText: { color: colors.redDark },
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 11,
    borderRadius: 12,
    backgroundColor: colors.successSoft,
  },
  noteText: { flex: 1, color: colors.success, fontSize: 11, lineHeight: 16, fontWeight: '600' },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.38 },
});
