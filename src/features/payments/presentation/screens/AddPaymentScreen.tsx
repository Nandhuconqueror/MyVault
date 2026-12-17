import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Text } from 'react-native';

import { useAppContainer } from '@/src/app/providers/AppContainerProvider';
import { logger } from '@/src/core/logging/logger';
import {
  reconcileNotifications,
  syncDefaultRemindersForReference,
} from '@/src/features/reminders/application/use-cases/reminderUseCases';
import { ScreenContainer } from '@/src/shared/components';
import { useAppTheme } from '@/src/shared/theme';

import { createPayment } from '../../application/use-cases/paymentUseCases';
import { CreatePaymentInput } from '../../domain/entities/Payment';
import { PaymentForm } from '../forms/PaymentForm';

export function AddPaymentScreen() {
  const container = useAppContainer();
  const { payments: paymentRepo } = container;
  const { theme } = useAppTheme();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCreate = async (input: CreatePaymentInput) => {
    setIsSubmitting(true);
    try {
      const created = await createPayment(paymentRepo, input);
      await syncDefaultRemindersForReference(
        container.reminders,
        'payment',
        created.id,
        [7, 3, 1, 0]
      );
      await reconcileNotifications(container, container.notifications);
      router.back();
    } catch {
      logger.error('Payments', 'Failed to create payment');
      Alert.alert('Save Failed', 'Unable to save payment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScreenContainer>
      <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
        Amounts are stored as exact integer paise without floating-point rounding.
      </Text>
      <PaymentForm
        submitLabel="Save Payment"
        isSubmitting={isSubmitting}
        onSubmit={handleCreate}
      />
    </ScreenContainer>
  );
}
