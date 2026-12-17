import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  Card,
  EmptyState,
  LoadingState,
  ScreenContainer,
  SectionHeader,
} from '@/src/shared/components';
import { useAppTheme } from '@/src/shared/theme';

import { formatPaiseToRupees } from '../../domain/rules/money';
import {
  getPaymentCategoryLabel,
  PaymentFilter,
} from '../../domain/rules/paymentRecurrence';
import { usePayments } from '../hooks/usePayments';

const FILTER_OPTIONS: { label: string; value: PaymentFilter }[] = [
  { label: 'Upcoming', value: 'upcoming' },
  { label: 'Overdue', value: 'overdue' },
  { label: 'Paid', value: 'paid' },
  { label: 'All', value: 'all' },
];

export function PaymentsScreen() {
  const { theme } = useAppTheme();
  const [filter, setFilter] = useState<PaymentFilter>('upcoming');
  const { payments, isLoading, error } = usePayments(filter);

  const totalMinor = payments.reduce(
    (sum, payment) => sum + (payment.amountMinor ?? 0),
    0
  );

  return (
    <ScreenContainer>
      <View style={styles.headerRow}>
        <View style={styles.headerText}>
          <Text style={[theme.typography.title, { color: theme.colors.textPrimary }]}>
            Payments
          </Text>
          <Text
            style={[
              theme.typography.body,
              { color: theme.colors.textSecondary, marginTop: 2 },
            ]}
          >
            Bills, EMIs, subscriptions, and history
          </Text>
        </View>
        <Pressable
          onPress={() => router.push('/payments/add')}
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
            + Add Bill
          </Text>
        </Pressable>
      </View>

      <Card elevated>
        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
          {filter.toUpperCase()} TOTAL ({payments.length})
        </Text>
        <Text
          style={[
            theme.typography.title,
            { color: theme.colors.textPrimary, marginTop: 4 },
          ]}
        >
          {formatPaiseToRupees(totalMinor, 'INR')}
        </Text>
      </Card>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: theme.spacing.xs }}
      >
        {FILTER_OPTIONS.map((option) => {
          const selected = filter === option.value;
          return (
            <Pressable
              key={option.value}
              onPress={() => setFilter(option.value)}
              style={[
                styles.filterChip,
                {
                  backgroundColor: selected
                    ? theme.colors.primarySoft
                    : theme.colors.surface,
                  borderColor: selected
                    ? theme.colors.primary
                    : theme.colors.border,
                  borderRadius: theme.radius.pill,
                },
              ]}
            >
              <Text
                style={[
                  theme.typography.caption,
                  {
                    color: selected
                      ? theme.colors.primary
                      : theme.colors.textSecondary,
                  },
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <SectionHeader title="Payment Schedule" />

      {isLoading ? (
        <LoadingState message="Loading payments..." />
      ) : error ? (
        <Card>
          <Text style={[theme.typography.body, { color: theme.colors.danger }]}>
            {error}
          </Text>
        </Card>
      ) : payments.length === 0 ? (
        <EmptyState
          icon={{
            ios: 'indianrupeesign.circle',
            android: 'payments',
            web: 'payments',
          }}
          title="No payments in this view"
          description="Add a one-time or recurring bill to track due dates and keep payment history locally."
          actionLabel="Add Payment"
          onActionPress={() => router.push('/payments/add')}
        />
      ) : (
        <View style={{ gap: theme.spacing.sm }}>
          {payments.map((payment) => {
            const statusColor =
              payment.status === 'paid'
                ? theme.colors.success
                : payment.status === 'skipped'
                  ? theme.colors.textMuted
                  : theme.colors.primary;

            return (
              <Pressable
                key={payment.id}
                onPress={() =>
                  router.push({
                    pathname: '/payments/[id]',
                    params: { id: payment.id },
                  })
                }
                accessibilityRole="button"
              >
                <Card>
                  <View style={styles.topRow}>
                    <Text
                      style={[
                        theme.typography.subheading,
                        { color: theme.colors.textPrimary, flex: 1 },
                      ]}
                    >
                      {payment.title}
                    </Text>
                    <Text
                      style={[
                        theme.typography.subheading,
                        { color: theme.colors.textPrimary },
                      ]}
                    >
                      {formatPaiseToRupees(payment.amountMinor, payment.currency)}
                    </Text>
                  </View>

                  <Text
                    style={[
                      theme.typography.body,
                      { color: theme.colors.textSecondary, marginTop: 4 },
                    ]}
                  >
                    {getPaymentCategoryLabel(payment.category)}
                    {payment.payee ? `  •  ${payment.payee}` : ''}
                  </Text>

                  <View style={styles.metaRow}>
                    <Text
                      style={[
                        theme.typography.caption,
                        { color: theme.colors.textMuted },
                      ]}
                    >
                      Due {payment.dueDate} • {payment.recurrence}
                    </Text>
                    <Text style={[theme.typography.caption, { color: statusColor }]}>
                      {payment.status.toUpperCase()}
                    </Text>
                  </View>
                </Card>
              </Pressable>
            );
          })}
        </View>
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
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
});
