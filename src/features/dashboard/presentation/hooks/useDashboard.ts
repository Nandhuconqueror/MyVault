import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useAppContainer } from '@/src/app/providers/AppContainerProvider';
import { logger } from '@/src/core/logging/logger';

import {
  DashboardSummary,
  getDashboardSummary,
} from '../../application/use-cases/getDashboardSummary';

export function useDashboard() {
  const container = useAppContainer();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getDashboardSummary({
        cards: container.cards,
        documents: container.documents,
        payments: container.payments,
        events: container.events,
      });
      setSummary(data);
    } catch {
      logger.error('Dashboard', 'Failed to load dashboard summary');
      setError('Unable to load vault summary.');
    } finally {
      setIsLoading(false);
    }
  }, [container]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  return {
    summary,
    isLoading,
    error,
    reload: load,
  };
}
