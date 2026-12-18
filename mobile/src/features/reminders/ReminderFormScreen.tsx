import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, typography } from '../../core/theme/tokens';
import {
  RecurrenceRule,
  ReminderInput,
  validateReminderInput,
} from '../../domain/reminders/ReminderModels';

interface ReminderFormScreenProps {
  onSave: (input: ReminderInput) => Promise<void>;
  onCancel: () => void;
}

const RULES: RecurrenceRule[] = ['NONE', 'WEEKLY', 'MONTHLY', 'YEARLY'];

export function ReminderFormScreen({ onSave, onCancel }: ReminderFormScreenProps) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [dueAtUtc, setDueAtUtc] = useState('');
  const [timeZoneId, setTimeZoneId] = useState('Asia/Kolkata');
  const [recurrenceRule, setRecurrenceRule] = useState<RecurrenceRule>('MONTHLY');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setError(null);
    const input: ReminderInput = {
      title,
      amount: amount || undefined,
      currency: 'INR',
      dueAtUtc,
      timeZoneId,
      recurrenceRule,
      offsetMinutes: [0, 1440],
    };

    try {
      validateReminderInput(input);
      setSaving(true);
      await onSave(input);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save reminder.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Add Reminder</Text>

      <Text style={styles.privacyNote}>
        Lock-screen notifications stay generic ("You have a reminder.") and never expose bill amounts or titles.
      </Text>

      <TextInput
        accessibilityLabel="Reminder title"
        placeholder="Title (e.g. Credit Card Bill)"
        placeholderTextColor={colors.textSecondary}
        value={title}
        onChangeText={setTitle}
        style={styles.input}
      />

      <TextInput
        accessibilityLabel="Amount (optional)"
        keyboardType="decimal-pad"
        placeholder="Amount (optional)"
        placeholderTextColor={colors.textSecondary}
        value={amount}
        onChangeText={setAmount}
        style={styles.input}
      />

      <TextInput
        accessibilityLabel="Due date UTC"
        placeholder="Due UTC (e.g. 2026-12-25T09:00:00Z)"
        placeholderTextColor={colors.textSecondary}
        value={dueAtUtc}
        onChangeText={setDueAtUtc}
        style={styles.input}
      />

      <TextInput
        accessibilityLabel="Timezone"
        placeholder="IANA Timezone (e.g. Asia/Kolkata)"
        placeholderTextColor={colors.textSecondary}
        value={timeZoneId}
        onChangeText={setTimeZoneId}
        style={styles.input}
      />

      <View style={styles.row}>
        {RULES.map(rule => (
          <Pressable
            key={rule}
            accessibilityRole="button"
            style={[styles.chip, recurrenceRule === rule && styles.chipActive]}
            onPress={() => setRecurrenceRule(rule)}
          >
            <Text style={[styles.chipText, recurrenceRule === rule && styles.chipTextActive]}>
              {rule}
            </Text>
          </Pressable>
        ))}
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Save reminder"
        disabled={saving}
        style={styles.primaryButton}
        onPress={handleSave}
      >
        <Text style={styles.primaryButtonText}>{saving ? 'Saving...' : 'Save reminder'}</Text>
      </Pressable>

      <Pressable accessibilityRole="button" style={styles.cancelButton} onPress={onCancel}>
        <Text style={styles.cancelButtonText}>Cancel</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 12 },
  title: { fontSize: typography.scale.titleLarge, fontWeight: '700', color: colors.textPrimary },
  privacyNote: { fontSize: typography.scale.small, color: colors.textSecondary, lineHeight: 18 },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    minHeight: 48,
    fontSize: typography.scale.body,
    color: colors.textPrimary,
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    minHeight: 44,
    borderRadius: 8,
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  chipText: { color: colors.textSecondary, fontSize: typography.scale.caption },
  chipTextActive: { color: colors.primary, fontWeight: '600' },
  errorText: { color: colors.danger, fontSize: typography.scale.caption },
  primaryButton: {
    backgroundColor: colors.primary,
    minHeight: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  primaryButtonText: { color: colors.surface, fontSize: typography.scale.body, fontWeight: '600' },
  cancelButton: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  cancelButtonText: { color: colors.textSecondary, fontSize: typography.scale.caption },
});
