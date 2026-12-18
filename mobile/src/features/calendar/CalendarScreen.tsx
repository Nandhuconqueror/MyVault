import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, typography } from '../../core/theme/tokens';
import {
  CalendarEventType,
  CalendarViewMode,
  ExpandedCalendarOccurrence,
} from '../../domain/calendar/CalendarModels';

interface CalendarScreenProps {
  occurrences: ExpandedCalendarOccurrence[];
  onAddEvent: () => void;
  onSelectEvent?: (occurrence: ExpandedCalendarOccurrence) => void;
}

const EVENT_TYPE_MARKER: Record<CalendarEventType, string> = {
  Birthday: '[Cake]',
  Anniversary: '[Ring]',
  Renewal: '[Renew]',
  Custom: '[Event]',
};

export function CalendarScreen({
  occurrences,
  onAddEvent,
  onSelectEvent,
}: CalendarScreenProps) {
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Calendar</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add event"
          style={styles.addButton}
          onPress={onAddEvent}
        >
          <Text style={styles.addButtonText}>Add event</Text>
        </Pressable>
      </View>

      <View style={styles.switcher}>
        {(['month', 'week', 'agenda'] as CalendarViewMode[]).map(mode => (
          <Pressable
            key={mode}
            accessibilityRole="button"
            accessibilityLabel={`${mode} view`}
            style={[styles.tab, viewMode === mode && styles.tabActive]}
            onPress={() => setViewMode(mode)}
          >
            <Text style={[styles.tabText, viewMode === mode && styles.tabTextActive]}>
              {mode.toUpperCase()}
            </Text>
          </Pressable>
        ))}
      </View>

      <FlatList
        data={occurrences}
        keyExtractor={item => `${item.calendarEventId}-${item.occurrenceDate}`}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No upcoming occasions in this view.</Text>
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            style={styles.eventTile}
            onPress={() => onSelectEvent?.(item)}
          >
            <View style={styles.rowTop}>
              <Text style={styles.marker}>
                {`${EVENT_TYPE_MARKER[item.eventType]} ${item.eventType}`}
              </Text>
              <Text style={styles.dateText}>{item.occurrenceDate}</Text>
            </View>
            <Text style={styles.eventTitle}>{item.title}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 16, gap: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: typography.scale.titleLarge, fontWeight: '700', color: colors.textPrimary },
  addButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    minHeight: 44,
    borderRadius: 8,
    justifyContent: 'center',
  },
  addButtonText: { color: colors.surface, fontWeight: '600', fontSize: typography.scale.caption },
  switcher: { flexDirection: 'row', gap: 8 },
  tab: {
    flex: 1,
    minHeight: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  tabText: { fontSize: typography.scale.small, color: colors.textSecondary, fontWeight: '600' },
  tabTextActive: { color: colors.primary },
  listContent: { gap: 10 },
  eventTile: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 4,
  },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between' },
  marker: { fontSize: typography.scale.small, color: colors.primary, fontWeight: '600' },
  dateText: { fontSize: typography.scale.small, color: colors.textSecondary, fontVariant: ['tabular-nums'] },
  eventTitle: { fontSize: typography.scale.body, fontWeight: '700', color: colors.textPrimary },
  emptyText: { color: colors.textSecondary, textAlign: 'center', marginTop: 32 },
});
