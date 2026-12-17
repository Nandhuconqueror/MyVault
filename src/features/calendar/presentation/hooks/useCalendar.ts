import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useAppContainer } from '@/src/app/providers/AppContainerProvider';
import { logger } from '@/src/core/logging/logger';

import {
  CalendarOverview,
  getCalendarOverview,
} from '../../application/use-cases/eventUseCases';

export function useCalendar(year: number, month: number) {
  const { events: eventRepo, documents: docRepo } = useAppContainer();
  const [overview, setOverview] = useState<CalendarOverview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getCalendarOverview(eventRepo, docRepo, year, month);
      setOverview(data);
    } catch {
      logger.error('Calendar', 'Failed to load calendar events');
      setError('Unable to load calendar events.');
    } finally {
      setIsLoading(false);
    }
  }, [eventRepo, docRepo, year, month]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  return {
    overview,
    isLoading,
    error,
    reload: load,
  };
}
