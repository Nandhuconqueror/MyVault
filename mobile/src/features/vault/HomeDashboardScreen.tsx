import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, typography } from '../../core/theme/tokens';
import { ExpandedCalendarOccurrence } from '../../domain/calendar/CalendarModels';
import { ReminderSummary } from '../../domain/reminders/ReminderModels';

interface HomeDashboardScreenProps {
  userName?: string | null;
  upcomingPayments: ReminderSummary[];
  upcomingOccasions: ExpandedCalendarOccurrence[];
  onQuickAddCard: () => void;
  onQuickAddDocument: () => void;
  onQuickAddReminder: () => void;
  onQuickAddEvent: () => void;
  onOpenSettings: () => void;
}

export function HomeDashboardScreen({
  userName,
  upcomingPayments,
  upcomingOccasions,
  onQuickAddCard,
  onQuickAddDocument,
  onQuickAddReminder,
  onQuickAddEvent,
  onOpenSettings,
}: HomeDashboardScreenProps) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>
            {userName ? `Welcome, ${userName}` : 'Welcome to MyVault'}
          </Text>
          <Text style={styles.vaultBadge}>Vault Unlocked • Encrypted</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={onOpenSettings}>
          <Text style={styles.settingsLink}>Settings</Text>
        </Pressable>
      </View>

      <View style={styles.quickGrid}>
        {[
          { label: 'Add Card', onPress: onQuickAddCard },
          { label: 'Add Document', onPress: onQuickAddDocument },
          { label: 'Add Reminder', onPress: onQuickAddReminder },
          { label: 'Add Event', onPress: onQuickAddEvent },
        ].map(action => (
          <Pressable
            key={action.label}
            accessibilityRole="button"
            style={styles.quickAction}
            onPress={action.onPress}
          >
            <Text style={styles.quickActionText}>{action.label}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Upcoming payments</Text>
        {upcomingPayments.length === 0 ? (
          <Text style={styles.emptyText}>No upcoming payment reminders.</Text>
        ) : (
          upcomingPayments.map(p => (
            <View key={p.reminderId} style={styles.itemRow}>
              <Text style={styles.itemTitle}>{p.title}</Text>
              <Text style={styles.itemSub}>{p.dueAtUtc}</Text>
            </View>
          ))
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Upcoming occasions</Text>
        {upcomingOccasions.length === 0 ? (
          <Text style={styles.emptyText}>No upcoming birthdays or anniversaries.</Text>
        ) : (
          upcomingOccasions.map(ev => (
            <View key={`${ev.calendarEventId}-${ev.occurrenceDate}`} style={styles.itemRow}>
              <Text style={styles.itemTitle}>{ev.title}</Text>
              <Text style={styles.itemSub}>
                {ev.eventType} • {ev.occurrenceDate}
              </Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greeting: { fontSize: typography.scale.title, fontWeight: '700', color: colors.textPrimary },
  vaultBadge: { fontSize: typography.scale.small, color: colors.success, fontWeight: '600' },
  settingsLink: { color: colors.primary, fontWeight: '600', fontSize: typography.scale.caption },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  quickAction: {
    width: '48%',
    backgroundColor: colors.primaryLight,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 10,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionText: { color: colors.primary, fontWeight: '600', fontSize: typography.scale.caption },
  section: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 10,
  },
  sectionTitle: { fontSize: typography.scale.body, fontWeight: '700', color: colors.textPrimary },
  emptyText: { fontSize: typography.scale.caption, color: colors.textSecondary },
  itemRow: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 8, gap: 2 },
  itemTitle: { fontSize: typography.scale.caption, fontWeight: '600', color: colors.textPrimary },
  itemSub: { fontSize: typography.scale.small, color: colors.textSecondary },
});
