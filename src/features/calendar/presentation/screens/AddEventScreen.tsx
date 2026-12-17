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

import { createEvent } from '../../application/use-cases/eventUseCases';
import { CreateEventInput } from '../../domain/entities/CalendarEvent';
import { EventForm } from '../forms/EventForm';

export function AddEventScreen() {
  const container = useAppContainer();
  const { events: eventRepo } = container;
  const { theme } = useAppTheme();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCreate = async (input: CreateEventInput) => {
    setIsSubmitting(true);
    try {
      const created = await createEvent(eventRepo, input);
      await syncDefaultRemindersForReference(
        container.reminders,
        'event',
        created.id,
        [1, 0]
      );
      await reconcileNotifications(container, container.notifications);
      router.back();
    } catch {
      logger.error('Calendar', 'Failed to create event');
      Alert.alert('Save Failed', 'Unable to save event.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScreenContainer>
      <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
        Dates are stored in date-only format (YYYY-MM-DD) so they never shift across timezones.
      </Text>
      <EventForm
        submitLabel="Save Event"
        isSubmitting={isSubmitting}
        onSubmit={handleCreate}
      />
    </ScreenContainer>
  );
}
