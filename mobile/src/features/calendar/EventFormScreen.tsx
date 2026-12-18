import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, typography } from '../../core/theme/tokens';
import {
  CalendarEventInput,
  CalendarEventType,
  validateCalendarEventInput,
} from '../../domain/calendar/CalendarModels';

interface EventFormScreenProps {
  onSave: (input: CalendarEventInput) => Promise<void>;
  onCancel: () => void;
}

const EVENT_TYPES: CalendarEventType[] = ['Birthday', 'Anniversary', 'Renewal', 'Custom'];

export function EventFormScreen({ onSave, onCancel }: EventFormScreenProps) {
  const [eventType, setEventType] = useState<CalendarEventType>('Birthday');
  const [title, setTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [recurrenceRule, setRecurrenceRule] = useState<'YEARLY' | 'NONE'>('YEARLY');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    setError(null);
    const input: CalendarEventInput = {
      eventType,
      title,
      eventDate,
      timeZoneId: 'Asia/Kolkata',
      recurrenceRule,
      notes: notes || undefined,
    };

    try {
      validateCalendarEventInput(input);
      await onSave(input);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save event.');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Add Event</Text>

      <View style={styles.row}>
        {EVENT_TYPES.map(t => (
          <Pressable
            key={t}
            accessibilityRole="button"
            style={[styles.chip, eventType === t && styles.chipActive]}
            onPress={() => setEventType(t)}
          >
            <Text style={[styles.chipText, eventType === t && styles.chipTextActive]}>{t}</Text>
          </Pressable>
        ))}
      </View>

      <TextInput
        accessibilityLabel="Event title"
        placeholder="Title (e.g. Mom Birthday)"
        placeholderTextColor={colors.textSecondary}
        value={title}
        onChangeText={setTitle}
        style={styles.input}
      />

      <TextInput
        accessibilityLabel="Event date"
        placeholder="Date (YYYY-MM-DD)"
        placeholderTextColor={colors.textSecondary}
        value={eventDate}
        onChangeText={setEventDate}
        style={styles.input}
      />

      <View style={styles.row}>
        {(['YEARLY', 'NONE'] as const).map(rule => (
          <Pressable
            key={rule}
            accessibilityRole="button"
            style={[styles.chip, recurrenceRule === rule && styles.chipActive]}
            onPress={() => setRecurrenceRule(rule)}
          >
            <Text style={[styles.chipText, recurrenceRule === rule && styles.chipTextActive]}>
              {rule === 'YEARLY' ? 'Repeat Annually' : 'One-time'}
            </Text>
          </Pressable>
        ))}
      </View>

      <TextInput
        accessibilityLabel="Notes (optional)"
        placeholder="Notes (optional)"
        placeholderTextColor={colors.textSecondary}
        value={notes}
        onChangeText={setNotes}
        style={styles.input}
      />

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Save event"
        style={styles.primaryButton}
        onPress={handleSave}
      >
        <Text style={styles.primaryButtonText}>Save event</Text>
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
