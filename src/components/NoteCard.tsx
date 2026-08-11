import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Note } from '../domain/note';
import { formatRuDate } from '../domain/noteUtils';
import { colors, layout } from '../theme';

interface NoteCardProps {
  note: Note;
  onEdit: (note: Note) => void;
  onDelete: (note: Note) => void;
}

export function NoteCard({ note, onEdit, onDelete }: NoteCardProps) {
  return (
    <View testID={`note-card-${note.id}`} style={styles.card} accessibilityLabel={note.title}>
      <View style={styles.dateColumn}>
        <View style={styles.calendarIcon}>
          <Ionicons name="calendar-clear-outline" size={19} color={colors.red} />
        </View>
        <Text style={styles.date}>{formatRuDate(note.date)}</Text>
        <Text style={styles.time}>{note.time}</Text>
      </View>

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {note.title}
        </Text>
        <Text style={styles.content} numberOfLines={3}>
          {note.content}
        </Text>
        <View style={styles.footer}>
          <View style={styles.localBadge}>
            <Ionicons name="cloud-offline-outline" size={13} color={colors.success} />
            <Text style={styles.localBadgeText}>локально</Text>
          </View>
          <View style={styles.buttons}>
            <Pressable
              testID={`edit-note-${note.id}`}
              accessibilityRole="button"
              accessibilityLabel={`Редактировать ${note.title}`}
              onPress={() => onEdit(note)}
              style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
            >
              <Ionicons name="create-outline" size={19} color={colors.navySoft} />
            </Pressable>
            <Pressable
              testID={`delete-note-${note.id}`}
              accessibilityRole="button"
              accessibilityLabel={`Удалить ${note.title}`}
              onPress={() => onDelete(note)}
              style={({ pressed }) => [styles.iconButton, styles.deleteButton, pressed && styles.pressed]}
            >
              <Ionicons name="trash-outline" size={18} color={colors.red} />
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: layout.radius,
    padding: 16,
    flexDirection: 'row',
    gap: 16,
    shadowColor: colors.ink,
    shadowOpacity: 0.055,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 1,
  },
  dateColumn: {
    width: 82,
    alignItems: 'center',
    paddingRight: 14,
    borderRightColor: colors.line,
    borderRightWidth: 1,
  },
  calendarIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  date: { color: colors.ink, fontSize: 12, fontWeight: '800', textAlign: 'center' },
  time: { color: colors.red, fontSize: 13, fontWeight: '900', marginTop: 4 },
  body: { flex: 1, minWidth: 0 },
  title: { color: colors.ink, fontSize: 17, lineHeight: 21, fontWeight: '800' },
  content: { color: colors.inkMuted, fontSize: 13, lineHeight: 19, marginTop: 6 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  localBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 11,
    paddingHorizontal: 8,
    height: 24,
    backgroundColor: colors.successSoft,
  },
  localBadgeText: { color: colors.success, fontSize: 10, fontWeight: '800' },
  buttons: { flexDirection: 'row', gap: 7 },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.panel,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButton: { backgroundColor: colors.dangerSoft, borderColor: '#F7CBD1' },
  pressed: { opacity: 0.62, transform: [{ scale: 0.97 }] },
});
