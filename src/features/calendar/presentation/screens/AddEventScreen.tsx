import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Text } from 'react-native';

import { useAppContainer } from '@/src/app/providers/AppContainerProvider';
import { logger } from '@/src/core/logging/logger';
import { ScreenContainer } from '@/src/shared/components';
import { useAppTheme } from '@/src/shared/theme';

import { createEvent } from '../../application/use-cases/eventUseCases';
import { CreateEventInput } from '../../domain/entities/CalendarEvent';
import { EventForm } from '../forms/EventForm';

export function AddEventScreen() {
  const { events: eventRepo } = useAppContainer();
  const { theme } = useAppTheme();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCreate = async (input: CreateEventInput) => {
    setIsSubmitting(true);
    try {
      await createEvent(eventRepo, input);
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
