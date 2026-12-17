import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppContainer } from '@/src/app/providers/AppContainerProvider';
import { logger } from '@/src/core/logging/logger';
import {
  deleteRemindersForReference,
  reconcileNotifications,
} from '@/src/features/reminders/application/use-cases/reminderUseCases';
import {
  Card,
  EmptyState,
  LoadingState,
  ScreenContainer,
} from '@/src/shared/components';
import { useAppTheme } from '@/src/shared/theme';

import {
  deleteEvent,
  getEventById,
  updateEvent,
} from '../../application/use-cases/eventUseCases';
import {
  CalendarEvent,
  CreateEventInput,
} from '../../domain/entities/CalendarEvent';
import { getEventTypeLabel } from '../../domain/rules/eventRecurrence';
import { EventForm } from '../forms/EventForm';

export function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const container = useAppContainer();
  const { events: eventRepo } = container;
  const { theme } = useAppTheme();

  const [event, setEvent] = useState<CalendarEvent | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(id));
  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    if (!id) {
      return;
    }

    getEventById(eventRepo, id)
      .then((found) => {
        if (active) setEvent(found);
      })
      .catch(() => {
        logger.error('Calendar', 'Failed to load event detail');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [eventRepo, id]);

  const handleUpdate = async (input: CreateEventInput) => {
    if (!event) return;
    setIsSubmitting(true);
    try {
      const updated = await updateEvent(eventRepo, event.id, input);
      if (updated) {
        await reconcileNotifications(container, container.notifications);
        setEvent(updated);
        setIsEditing(false);
      }
    } catch {
      logger.error('Calendar', 'Failed to update event');
      Alert.alert('Update Failed', 'Unable to update event.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDelete = () => {
    if (!event) return;
    Alert.alert('Delete Event', 'Remove this event from Calendar?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteRemindersForReference(
              container.reminders,
              'event',
              event.id
            );
            await deleteEvent(eventRepo, event.id);
            await reconcileNotifications(container, container.notifications);
            router.back();
          } catch {
            logger.error('Calendar', 'Failed to delete event');
            Alert.alert('Delete Failed', 'Unable to delete event.');
          }
        },
      },
    ]);
  };

  if (isLoading) {
    return (
      <ScreenContainer scrollable={false}>
        <LoadingState message="Loading event..." />
      </ScreenContainer>
    );
  }

  if (!event) {
    return (
      <ScreenContainer>
        <EmptyState
          icon={{
            ios: 'calendar',
            android: 'calendar_today',
            web: 'calendar_today',
          }}
          title="Event not found"
          description="This event may have been deleted."
          actionLabel="Back to Calendar"
          onActionPress={() => router.back()}
        />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      {isEditing ? (
        <View style={{ gap: theme.spacing.md }}>
          <EventForm
            initialEvent={event}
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
              {getEventTypeLabel(event.eventType).toUpperCase()}
            </Text>
            <Text
              style={[
                theme.typography.title,
                { color: theme.colors.textPrimary, marginTop: 4 },
              ]}
            >
              {event.title}
            </Text>
            <Text
              style={[
                theme.typography.heading,
                { color: theme.colors.textSecondary, marginTop: theme.spacing.sm },
              ]}
            >
              {event.eventDate}
            </Text>
          </Card>

          <Card>
            <View style={styles.detailRow}>
              <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
                Recurrence
              </Text>
              <Text style={[theme.typography.subheading, { color: theme.colors.textPrimary }]}>
                {event.repeatsYearly ? 'Annually' : 'One-time'}
              </Text>
            </View>
          </Card>

          {event.notes ? (
            <Card>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                Notes
              </Text>
              <Text
                style={[
                  theme.typography.body,
                  { color: theme.colors.textPrimary, marginTop: 4 },
                ]}
              >
                {event.notes}
              </Text>
            </Card>
          ) : null}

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
                Edit Event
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
    paddingVertical: 4,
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
});
