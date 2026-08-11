import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '../theme';

interface SnackbarProps {
  message: string | null;
  actionLabel?: string;
  onAction?: () => void;
  onClose: () => void;
}

export function Snackbar({ message, actionLabel, onAction, onClose }: SnackbarProps) {
  if (!message) return null;

  return (
    <View style={styles.snackbar} accessibilityLiveRegion="polite">
      <Ionicons name="checkmark-circle" size={20} color="#65D5A2" />
      <Text style={styles.message}>{message}</Text>
      {actionLabel && onAction ? (
        <Pressable
          testID="snackbar-action"
          accessibilityRole="button"
          onPress={onAction}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}
        >
          <Text style={styles.actionText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Закрыть уведомление"
        onPress={onClose}
        style={({ pressed }) => [styles.close, pressed && styles.pressed]}
      >
        <Ionicons name="close" size={19} color="#BAC3D5" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  snackbar: {
    position: 'absolute',
    left: 18,
    right: 18,
    bottom: 18,
    maxWidth: 620,
    alignSelf: 'center',
    minHeight: 54,
    paddingHorizontal: 15,
    borderRadius: 15,
    backgroundColor: colors.navy,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  message: { color: colors.paper, fontSize: 13, fontWeight: '700', flex: 1 },
  action: { minHeight: 44, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center' },
  actionText: { color: '#FF8791', fontSize: 12, fontWeight: '900' },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -9 },
  pressed: { opacity: 0.65 },
});
