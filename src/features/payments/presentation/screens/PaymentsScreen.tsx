import React from 'react';
import { Text, View } from 'react-native';

import {
  EmptyState,
  LoadingState,
  ScreenContainer,
  SectionHeader,
} from '@/src/shared/components';
import { useAppTheme } from '@/src/shared/theme';

export function PaymentsScreen() {
  const { theme } = useAppTheme();
  const isLoading = false;

  if (isLoading) {
    return (
      <ScreenContainer scrollable={false}>
        <LoadingState message="Loading payments..." />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <View>
        <Text style={[theme.typography.title, { color: theme.colors.textPrimary }]}>
          Payments
        </Text>
        <Text
          style={[
            theme.typography.body,
            { color: theme.colors.textSecondary, marginTop: theme.spacing.xs },
          ]}
        >
          Track bills, EMIs, subscriptions, and payment history
        </Text>
      </View>

      <SectionHeader title="Scheduled Payments" />
      <EmptyState
        icon={{
          ios: 'indianrupeesign.circle',
          android: 'payments',
          web: 'payments',
        }}
        title="No payments scheduled"
        description="One-time and recurring bills will appear here with due dates, reminders, and local payment history."
      />
    </ScreenContainer>
  );
}
