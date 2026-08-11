import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme';

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  busy?: boolean;
  danger?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  busy,
  danger,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} accessibilityLabel="Отмена" />
        <View style={styles.dialog} accessibilityViewIsModal>
          <View style={[styles.icon, danger ? styles.iconDanger : styles.iconInfo]}>
            <Ionicons
              name={danger ? 'trash-outline' : 'swap-horizontal-outline'}
              size={25}
              color={danger ? colors.red : colors.navySoft}
            />
          </View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
          <View style={styles.actions}>
            <Pressable
              testID="confirm-cancel"
              accessibilityRole="button"
              onPress={onCancel}
              disabled={busy}
              style={({ pressed }) => [styles.button, styles.cancel, pressed && styles.pressed]}
            >
              <Text style={styles.cancelText}>Отмена</Text>
            </Pressable>
            <Pressable
              testID="confirm-action"
              accessibilityRole="button"
              onPress={onConfirm}
              disabled={busy}
              style={({ pressed }) => [
                styles.button,
                danger ? styles.danger : styles.primary,
                pressed && styles.pressed,
                busy && styles.disabled,
              ]}
            >
              <Text style={styles.confirmText}>{busy ? 'Выполнение…' : confirmLabel}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(12, 20, 38, 0.62)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 22,
  },
  dialog: {
    width: '100%',
    maxWidth: 430,
    borderRadius: 22,
    backgroundColor: colors.paper,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 12 },
    elevation: 11,
  },
  icon: {
    width: 54,
    height: 54,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },
  iconDanger: { backgroundColor: colors.dangerSoft },
  iconInfo: { backgroundColor: '#EDF2FA' },
  title: { color: colors.ink, fontSize: 20, fontWeight: '900', textAlign: 'center' },
  message: {
    color: colors.inkMuted,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 8,
  },
  actions: { flexDirection: 'row', gap: 10, marginTop: 22, alignSelf: 'stretch' },
  button: {
    flex: 1,
    minHeight: 45,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  cancel: { borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.paper },
  primary: { backgroundColor: colors.navySoft },
  danger: { backgroundColor: colors.red },
  cancelText: { color: colors.inkMuted, fontWeight: '800', fontSize: 13 },
  confirmText: { color: colors.paper, fontWeight: '900', fontSize: 13 },
  pressed: { opacity: 0.72 },
  disabled: { opacity: 0.55 },
});
