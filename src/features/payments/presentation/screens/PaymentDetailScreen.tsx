import { router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppContainer } from '@/src/app/providers/AppContainerProvider';
import { logger } from '@/src/core/logging/logger';
import {
  deleteRemindersForReference,
  reconcileNotifications,
  syncDefaultRemindersForReference,
} from '@/src/features/reminders/application/use-cases/reminderUseCases';
import {
  Card,
  EmptyState,
  LoadingState,
  ScreenContainer,
  SectionHeader,
} from '@/src/shared/components';
import { useAppTheme } from '@/src/shared/theme';

import {
  deletePayment,
  getPaymentById,
  getPaymentHistory,
  markPaymentAsPaid,
  skipPayment,
  updatePayment,
} from '../../application/use-cases/paymentUseCases';
import {
  CreatePaymentInput,
  Payment,
  PaymentHistoryEntry,
} from '../../domain/entities/Payment';
import { formatPaiseToRupees } from '../../domain/rules/money';
import { getPaymentCategoryLabel } from '../../domain/rules/paymentRecurrence';
import { PaymentForm } from '../forms/PaymentForm';

export function PaymentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const container = useAppContainer();
  const { payments: paymentRepo } = container;
  const { theme } = useAppTheme();

  const [payment, setPayment] = useState<Payment | null>(null);
  const [history, setHistory] = useState<PaymentHistoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState(Boolean(id));
  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    if (!id) return;
    try {
      const [found, entries] = await Promise.all([
        getPaymentById(paymentRepo, id),
        getPaymentHistory(paymentRepo, id),
      ]);
      setPayment(found);
      setHistory(entries);
    } catch {
      logger.error('Payments', 'Failed to load payment detail');
    } finally {
      setIsLoading(false);
    }
  }, [paymentRepo, id]);

  useEffect(() => {
    let active = true;
    if (!id) {
      return;
    }

    Promise.all([
      getPaymentById(paymentRepo, id),
      getPaymentHistory(paymentRepo, id),
    ])
      .then(([found, entries]) => {
        if (active) {
          setPayment(found);
          setHistory(entries);
        }
      })
      .catch(() => {
        logger.error('Payments', 'Failed to load payment detail');
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [paymentRepo, id]);

  const handleMarkPaid = async () => {
    if (!payment) return;
    setIsSubmitting(true);
    try {
      const result = await markPaymentAsPaid(paymentRepo, payment.id);
      if (result) {
        if (result.nextOccurrence) {
          await syncDefaultRemindersForReference(
            container.reminders,
            'payment',
            result.nextOccurrence.id,
            [7, 3, 1, 0]
          );
        }
        await reconcileNotifications(container, container.notifications);
        await loadData();
        if (result.nextOccurrence) {
          Alert.alert(
            'Marked as Paid',
            `Recorded in payment history. Next recurring due date: ${result.nextOccurrence.dueDate}.`
          );
        }
      }
    } catch {
      logger.error('Payments', 'Failed to mark payment as paid');
      Alert.alert('Action Failed', 'Unable to mark payment as paid.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSkip = async () => {
    if (!payment) return;
    setIsSubmitting(true);
    try {
      await skipPayment(paymentRepo, payment.id);
      await reconcileNotifications(container, container.notifications);
      await loadData();
    } catch {
      logger.error('Payments', 'Failed to skip payment');
      Alert.alert('Action Failed', 'Unable to skip payment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (input: CreatePaymentInput) => {
    if (!payment) return;
    setIsSubmitting(true);
    try {
      const updated = await updatePayment(paymentRepo, payment.id, input);
      if (updated) {
        await reconcileNotifications(container, container.notifications);
        setPayment(updated);
        setIsEditing(false);
      }
    } catch {
      logger.error('Payments', 'Failed to update payment');
      Alert.alert('Update Failed', 'Unable to update payment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDelete = () => {
    if (!payment) return;
    Alert.alert(
      'Delete Payment',
      'Delete this payment and its history? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteRemindersForReference(
                container.reminders,
                'payment',
                payment.id
              );
              await deletePayment(paymentRepo, payment.id);
              await reconcileNotifications(container, container.notifications);
              router.back();
            } catch {
              logger.error('Payments', 'Failed to delete payment');
              Alert.alert('Delete Failed', 'Unable to delete payment.');
            }
          },
        },
      ]
    );
  };

  if (isLoading) {
    return (
      <ScreenContainer scrollable={false}>
        <LoadingState message="Loading payment..." />
      </ScreenContainer>
    );
  }

  if (!payment) {
    return (
      <ScreenContainer>
        <EmptyState
          icon={{
            ios: 'indianrupeesign.circle',
            android: 'payments',
            web: 'payments',
          }}
          title="Payment not found"
          description="This payment may have been deleted."
          actionLabel="Back to Payments"
          onActionPress={() => router.back()}
        />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      {isEditing ? (
        <View style={{ gap: theme.spacing.md }}>
          <PaymentForm
            initialPayment={payment}
            submitLabel="Save Changes"
            isSubmitting={isSubmitting}
            onSubmit={handleUpdate}
          />
          <Pressable
            onPress={() => setIsEditing(false)}
            style={[
              styles.secondaryButton,
              {
                borderColor: theme.colors.border,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Text style={[theme.typography.subheading, { color: theme.colors.textSecondary }]}>
              Cancel
            </Text>
          </Pressable>
        </View>
      ) : (
        <View style={{ gap: theme.spacing.md }}>
          <Card elevated>
            <Text style={[theme.typography.caption, { color: theme.colors.primary }]}>
              {getPaymentCategoryLabel(payment.category).toUpperCase()} • {payment.status.toUpperCase()}
            </Text>
            <Text
              style={[
                theme.typography.title,
                { color: theme.colors.textPrimary, marginTop: 4 },
              ]}
            >
              {payment.title}
            </Text>
            <Text
              style={[
                theme.typography.heading,
                { color: theme.colors.textPrimary, marginTop: theme.spacing.sm },
              ]}
            >
              {formatPaiseToRupees(payment.amountMinor, payment.currency)}
            </Text>
          </Card>

          <Card>
            <View style={[styles.detailRow, { borderBottomColor: theme.colors.border }]}>
              <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
                Due Date
              </Text>
              <Text style={[theme.typography.subheading, { color: theme.colors.textPrimary }]}>
                {payment.dueDate}
              </Text>
            </View>
            <View style={[styles.detailRow, { borderBottomColor: theme.colors.border }]}>
              <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
                Recurrence
              </Text>
              <Text style={[theme.typography.subheading, { color: theme.colors.textPrimary }]}>
                {payment.recurrence}
              </Text>
            </View>
            <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
              <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
                Payee
              </Text>
              <Text style={[theme.typography.subheading, { color: theme.colors.textPrimary }]}>
                {payment.payee ?? 'Not set'}
              </Text>
            </View>
          </Card>

          {payment.status === 'pending' ? (
            <View style={[styles.actionsRow, { gap: theme.spacing.sm }]}>
              <Pressable
                onPress={() => {
                  void handleMarkPaid();
                }}
                disabled={isSubmitting}
                style={[
                  styles.primaryButton,
                  {
                    backgroundColor: theme.colors.success,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <Text
                  style={[
                    theme.typography.subheading,
                    { color: theme.colors.primaryForeground },
                  ]}
                >
                  Mark as Paid
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  void handleSkip();
                }}
                disabled={isSubmitting}
                style={[
                  styles.secondaryButton,
                  {
                    borderColor: theme.colors.border,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <Text style={[theme.typography.subheading, { color: theme.colors.textSecondary }]}>
                  Skip
                </Text>
              </Pressable>
            </View>
          ) : null}

          <SectionHeader title={`Payment History (${history.length})`} />
          {history.length === 0 ? (
            <Card>
              <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
                No completed payments recorded for this item yet.
              </Text>
            </Card>
          ) : (
            <View style={{ gap: theme.spacing.xs }}>
              {history.map((entry) => (
                <Card key={entry.id}>
                  <View style={styles.historyRow}>
                    <Text
                      style={[
                        theme.typography.subheading,
                        { color: theme.colors.textPrimary },
                      ]}
                    >
                      {formatPaiseToRupees(entry.amountMinor, payment.currency)}
                    </Text>
                    <Text
                      style={[
                        theme.typography.caption,
                        { color: theme.colors.textMuted },
                      ]}
                    >
                      {entry.paidDate.slice(0, 10)}
                    </Text>
                  </View>
                </Card>
              ))}
            </View>
          )}

          <View style={[styles.actionsRow, { gap: theme.spacing.sm }]}>
            <Pressable
              onPress={() => setIsEditing(true)}
              style={[
                styles.primaryButton,
                {
                  backgroundColor: theme.colors.primary,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Text
                style={[
                  theme.typography.subheading,
                  { color: theme.colors.primaryForeground },
                ]}
              >
                Edit
              </Text>
            </Pressable>

            <Pressable
              onPress={confirmDelete}
              style={[
                styles.secondaryButton,
                {
                  borderColor: theme.colors.danger,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Text style={[theme.typography.subheading, { color: theme.colors.danger }]}>
                Delete
              </Text>
            </Pressable>
          </View>
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  actionsRow: {
    flexDirection: 'row',
  },
  primaryButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
  },
  secondaryButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderWidth: 1,
  },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
