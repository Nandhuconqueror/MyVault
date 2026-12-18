import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, typography } from '../../core/theme/tokens';
import { ReminderSummary } from '../../domain/reminders/ReminderModels';

interface ReminderDetailScreenProps {
  reminder: ReminderSummary;
  onMarkPaid: () => Promise<void>;
  onSnooze: () => Promise<void>;
  onDelete: () => Promise<void>;
}

export function ReminderDetailScreen({
  reminder,
  onMarkPaid,
  onSnooze,
  onDelete,
}: ReminderDetailScreenProps) {
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.status}>{reminder.status}</Text>
        <Text style={styles.title}>{reminder.title}</Text>
        {reminder.amount ? (
          <Text style={styles.amount}>
            {reminder.currency ?? 'INR'} {reminder.amount}
          </Text>
        ) : null}
        <Text style={styles.meta}>Due: {reminder.dueAtUtc}</Text>
        <Text style={styles.meta}>
          Repeat: {reminder.recurrenceRule} ({reminder.timeZoneId})
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Mark paid"
        style={styles.primaryButton}
        onPress={onMarkPaid}
      >
        <Text style={styles.primaryButtonText}>Mark paid</Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Snooze reminder"
        style={styles.secondaryButton}
        onPress={onSnooze}
      >
        <Text style={styles.secondaryButtonText}>Snooze 1 day</Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Delete reminder"
        style={styles.dangerButton}
        onPress={onDelete}
      >
        <Text style={styles.dangerButtonText}>Delete reminder</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 20, gap: 12 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    gap: 8,
  },
  status: { fontSize: typography.scale.small, color: colors.warning, fontWeight: '700' },
  title: { fontSize: typography.scale.title, fontWeight: '700', color: colors.textPrimary },
  amount: { fontSize: typography.scale.titleLarge, color: colors.primary, fontVariant: ['tabular-nums'] },
  meta: { fontSize: typography.scale.caption, color: colors.textSecondary },
  primaryButton: {
    backgroundColor: colors.success,
    minHeight: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: { color: colors.surface, fontSize: typography.scale.body, fontWeight: '600' },
  secondaryButton: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    minHeight: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: { color: colors.textPrimary, fontSize: typography.scale.body, fontWeight: '600' },
  dangerButton: {
    borderColor: colors.danger,
    borderWidth: 1,
    minHeight: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerButtonText: { color: colors.danger, fontSize: typography.scale.body, fontWeight: '600' },
});
