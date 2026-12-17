import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Text } from 'react-native';

import { useAppContainer } from '@/src/app/providers/AppContainerProvider';
import { logger } from '@/src/core/logging/logger';
import { ScreenContainer } from '@/src/shared/components';
import { useAppTheme } from '@/src/shared/theme';

import { createPayment } from '../../application/use-cases/paymentUseCases';
import { CreatePaymentInput } from '../../domain/entities/Payment';
import { PaymentForm } from '../forms/PaymentForm';

export function AddPaymentScreen() {
  const { payments: paymentRepo } = useAppContainer();
  const { theme } = useAppTheme();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCreate = async (input: CreatePaymentInput) => {
    setIsSubmitting(true);
    try {
      await createPayment(paymentRepo, input);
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
