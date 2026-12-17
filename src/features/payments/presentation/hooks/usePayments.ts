import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useAppContainer } from '@/src/app/providers/AppContainerProvider';
import { logger } from '@/src/core/logging/logger';

import { getPayments } from '../../application/use-cases/paymentUseCases';
import { Payment } from '../../domain/entities/Payment';
import { PaymentFilter } from '../../domain/rules/paymentRecurrence';

export function usePayments(filter: PaymentFilter) {
  const { payments: paymentRepo } = useAppContainer();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPayments = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await getPayments(paymentRepo, filter);
      setPayments(result);
    } catch {
      logger.error('Payments', 'Failed to load payments');
      setError('Unable to load payments from local storage.');
    } finally {
      setIsLoading(false);
    }
  }, [paymentRepo, filter]);

  useFocusEffect(
    useCallback(() => {
      void loadPayments();
    }, [loadPayments])
  );

  return {
    payments,
    isLoading,
    error,
    reload: loadPayments,
  };
}
