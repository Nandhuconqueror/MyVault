import React from 'react';
import { Text, View } from 'react-native';

import {
  EmptyState,
  LoadingState,
  ScreenContainer,
  SectionHeader,
} from '@/src/shared/components';
import { useAppTheme } from '@/src/shared/theme';

export function CalendarScreen() {
  const { theme } = useAppTheme();
  const isLoading = false;

  if (isLoading) {
    return (
      <ScreenContainer scrollable={false}>
        <LoadingState message="Loading calendar..." />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <View>
        <Text style={[theme.typography.title, { color: theme.colors.textPrimary }]}>
          Calendar
        </Text>
        <Text
          style={[
            theme.typography.body,
            { color: theme.colors.textSecondary, marginTop: theme.spacing.xs },
          ]}
        >
          Birthdays, anniversaries, renewals, and special dates
        </Text>
      </View>

      <SectionHeader title="Upcoming Dates" />
      <EmptyState
        icon={{ ios: 'calendar', android: 'calendar_today', web: 'calendar_today' }}
        title="No events recorded"
        description="Add birthdays, anniversaries, and renewal dates with annual recurrence and privacy-safe local reminders."
      />
    </ScreenContainer>
  );
}
