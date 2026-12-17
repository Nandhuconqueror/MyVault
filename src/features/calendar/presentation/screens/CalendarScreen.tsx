import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  Card,
  EmptyState,
  LoadingState,
  ScreenContainer,
  SectionHeader,
} from '@/src/shared/components';
import { useAppTheme } from '@/src/shared/theme';

import {
  CalendarOccurrence,
  daysInMonth,
  formatDateOnly,
} from '../../domain/rules/eventRecurrence';
import { useCalendar } from '../hooks/useCalendar';

type ViewMode = 'month' | 'agenda';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function CalendarScreen() {
  const { theme } = useAppTheme();
  const now = useMemo(() => new Date(), []);
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [viewMode, setViewMode] = useState<ViewMode>('month');

  const { overview, isLoading, error } = useCalendar(year, month);

  const goPrevMonth = () => {
    if (month === 1) {
      setYear((y) => y - 1);
      setMonth(12);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (month === 12) {
      setYear((y) => y + 1);
      setMonth(1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const totalDays = daysInMonth(year, month);

  const dayHasItem = useMemo(() => {
    const set = new Set<string>();
    for (const item of overview?.monthItems ?? []) {
      set.add(item.occurrenceDate);
    }
    return set;
  }, [overview]);

  const openOccurrence = (item: CalendarOccurrence) => {
    if (item.source === 'document_expiry') {
      router.push({
        pathname: '/documents/[id]',
        params: { id: item.sourceId },
      });
      return;
    }
    router.push({
      pathname: '/events/[id]',
      params: { id: item.sourceId },
    });
  };

  const displayedItems =
    viewMode === 'month'
      ? (overview?.monthItems ?? [])
      : (overview?.upcomingAgenda ?? []);

  return (
    <ScreenContainer>
      <View style={styles.headerRow}>
        <View style={styles.headerText}>
          <Text style={[theme.typography.title, { color: theme.colors.textPrimary }]}>
            Calendar
          </Text>
          <Text
            style={[
              theme.typography.body,
              { color: theme.colors.textSecondary, marginTop: 2 },
            ]}
          >
            Birthdays, anniversaries, and renewals
          </Text>
        </View>
        <Pressable
          onPress={() => router.push('/events/add')}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.addButton,
            {
              backgroundColor: theme.colors.primary,
              borderRadius: theme.radius.md,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.primaryForeground },
            ]}
          >
            + Add Event
          </Text>
        </Pressable>
      </View>

      <View style={[styles.modeRow, { gap: theme.spacing.sm }]}>
        {(['month', 'agenda'] as const).map((mode) => {
          const selected = viewMode === mode;
          return (
            <Pressable
              key={mode}
              onPress={() => setViewMode(mode)}
              style={[
                styles.modeButton,
                {
                  backgroundColor: selected
                    ? theme.colors.primarySoft
                    : theme.colors.surface,
                  borderColor: selected
                    ? theme.colors.primary
                    : theme.colors.border,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Text
                style={[
                  theme.typography.subheading,
                  {
                    color: selected
                      ? theme.colors.primary
                      : theme.colors.textSecondary,
                  },
                ]}
              >
                {mode === 'month' ? 'Month View' : 'Agenda View'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {isLoading ? (
        <LoadingState message="Loading calendar..." />
      ) : error ? (
        <Card>
          <Text style={[theme.typography.body, { color: theme.colors.danger }]}>
            {error}
          </Text>
        </Card>
      ) : (
        <>
          {overview && overview.todayItems.length > 0 ? (
            <>
              <SectionHeader title="Today" />
              <View style={{ gap: theme.spacing.xs }}>
                {overview.todayItems.map((item) => (
                  <Pressable key={item.id} onPress={() => openOccurrence(item)}>
                    <Card elevated>
                      <View style={styles.itemRow}>
                        <Text
                          style={[
                            theme.typography.subheading,
                            { color: theme.colors.primary, flex: 1 },
                          ]}
                        >
                          {item.title}
                        </Text>
                        <Text
                          style={[
                            theme.typography.caption,
                            { color: theme.colors.primary },
                          ]}
                        >
                          {item.categoryLabel}
                        </Text>
                      </View>
                    </Card>
                  </Pressable>
                ))}
              </View>
            </>
          ) : null}

          {viewMode === 'month' ? (
            <Card>
              <View style={styles.monthNavRow}>
                <Pressable onPress={goPrevMonth} hitSlop={8}>
                  <Text
                    style={[
                      theme.typography.subheading,
                      { color: theme.colors.primary },
                    ]}
                  >
                    ‹ Prev
                  </Text>
                </Pressable>
                <Text
                  style={[
                    theme.typography.subheading,
                    { color: theme.colors.textPrimary },
                  ]}
                >
                  {MONTH_NAMES[month - 1]} {year}
                </Text>
                <Pressable onPress={goNextMonth} hitSlop={8}>
                  <Text
                    style={[
                      theme.typography.subheading,
                      { color: theme.colors.primary },
                    ]}
                  >
                    Next ›
                  </Text>
                </Pressable>
              </View>

              <View style={styles.weekdaysRow}>
                {WEEKDAYS.map((dayName) => (
                  <Text
                    key={dayName}
                    style={[
                      theme.typography.caption,
                      styles.weekdayCell,
                      { color: theme.colors.textMuted },
                    ]}
                  >
                    {dayName}
                  </Text>
                ))}
              </View>

              <View style={styles.grid}>
                {Array.from({ length: firstWeekday }).map((_, idx) => (
                  <View key={`empty-${idx}`} style={styles.dayCell} />
                ))}
                {Array.from({ length: totalDays }).map((_, idx) => {
                  const dayNum = idx + 1;
                  const iso = formatDateOnly(year, month, dayNum);
                  const isToday = iso === overview?.todayIso;
                  const hasEvent = dayHasItem.has(iso);

                  return (
                    <View
                      key={iso}
                      style={[
                        styles.dayCell,
                        {
                          backgroundColor: isToday
                            ? theme.colors.primarySoft
                            : 'transparent',
                          borderRadius: theme.radius.sm,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          theme.typography.body,
                          {
                            color: isToday
                              ? theme.colors.primary
                              : theme.colors.textPrimary,
                            fontWeight: isToday ? '700' : '400',
                          },
                        ]}
                      >
                        {dayNum}
                      </Text>
                      {hasEvent ? (
                        <View
                          style={[
                            styles.dot,
                            { backgroundColor: theme.colors.primary },
                          ]}
                        />
                      ) : null}
                    </View>
                  );
                })}
              </View>
            </Card>
          ) : null}

          <SectionHeader
            title={
              viewMode === 'month'
                ? `${MONTH_NAMES[month - 1]} Events (${displayedItems.length})`
                : `Upcoming Agenda (${displayedItems.length})`
            }
          />

          {displayedItems.length === 0 ? (
            <EmptyState
              icon={{
                ios: 'calendar',
                android: 'calendar_today',
                web: 'calendar_today',
              }}
              title="No events in this view"
              description="Add birthdays, anniversaries, or renewals. Document expiry dates also appear here automatically."
              actionLabel="Add Event"
              onActionPress={() => router.push('/events/add')}
            />
          ) : (
            <View style={{ gap: theme.spacing.sm }}>
              {displayedItems.map((item) => (
                <Pressable key={item.id} onPress={() => openOccurrence(item)}>
                  <Card>
                    <View style={styles.itemRow}>
                      <Text
                        style={[
                          theme.typography.subheading,
                          { color: theme.colors.textPrimary, flex: 1 },
                        ]}
                      >
                        {item.title}
                      </Text>
                      <Text
                        style={[
                          theme.typography.caption,
                          { color: theme.colors.primary },
                        ]}
                      >
                        {item.occurrenceDate}
                      </Text>
                    </View>
                    <Text
                      style={[
                        theme.typography.caption,
                        { color: theme.colors.textSecondary, marginTop: 4 },
                      ]}
                    >
                      {item.categoryLabel}
                      {item.repeatsYearly ? ' • Repeats annually' : ''}
                    </Text>
                  </Card>
                </Pressable>
              ))}
            </View>
          )}
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerText: {
    flex: 1,
  },
  addButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  modeRow: {
    flexDirection: 'row',
  },
  modeButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderWidth: 1,
  },
  monthNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  weekdaysRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  weekdayCell: {
    width: '14.28%',
    textAlign: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginTop: 2,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
});
