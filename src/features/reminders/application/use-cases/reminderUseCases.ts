import { logger } from '@/src/core/logging/logger';
import { EventRepository } from '@/src/features/calendar/domain/repositories/EventRepository';
import { DocumentRepository } from '@/src/features/documents/domain/repositories/DocumentRepository';
import { PaymentRepository } from '@/src/features/payments/domain/repositories/PaymentRepository';
import { NotificationAdapter } from '@/src/infrastructure/notifications/NotificationAdapter';

import { ReminderReferenceType } from '../../domain/entities/Reminder';
import { ReminderRepository } from '../../domain/repositories/ReminderRepository';
import {
  DEFAULT_REMINDER_HOUR,
  DEFAULT_REMINDER_MINUTE,
  planScheduledReminders,
} from '../../domain/rules/reminderPlanner';

export interface ReconcileResult {
  granted: boolean;
  scheduledCount: number;
}

export async function reconcileNotifications(
  repos: {
    reminders: ReminderRepository;
    payments: PaymentRepository;
    documents: DocumentRepository;
    events: EventRepository;
  },
  adapter: NotificationAdapter,
  now: Date = new Date()
): Promise<ReconcileResult> {
  const permission = await adapter.getPermissionStatus();
  if (permission !== 'granted') {
    return { granted: false, scheduledCount: 0 };
  }

  const [reminders, payments, documents, events] = await Promise.all([
    repos.reminders.getAll(),
    repos.payments.getAll(),
    repos.documents.getAll(),
    repos.events.getAll(),
  ]);

  await adapter.cancelAllNotifications();

  const plan = planScheduledReminders(
    { reminders, payments, documents, events },
    now
  );

  const scheduledIds = new Map<string, string>();
  for (const item of plan) {
    try {
      const osId = await adapter.scheduleNotification({
        title: item.title,
        body: item.body,
        fireAt: item.fireAt,
      });
      scheduledIds.set(item.reminderId, osId);
    } catch {
      logger.warn('Reminders', 'Failed to schedule individual notification');
    }
  }

  for (const reminder of reminders) {
    const nextNotificationId = scheduledIds.get(reminder.id) ?? null;
    if (reminder.notificationId !== nextNotificationId) {
      await repos.reminders.update(reminder.id, {
        notificationId: nextNotificationId,
      });
    }
  }

  logger.info('Reminders', `Reconciled ${scheduledIds.size} notifications`);
  return {
    granted: true,
    scheduledCount: scheduledIds.size,
  };
}

export async function syncDefaultRemindersForReference(
  reminderRepo: ReminderRepository,
  referenceType: ReminderReferenceType,
  referenceId: string,
  offsets: number[],
  hour: number = DEFAULT_REMINDER_HOUR,
  minute: number = DEFAULT_REMINDER_MINUTE
): Promise<void> {
  await reminderRepo.deleteByReference(referenceType, referenceId);

  for (const offsetDays of offsets) {
    await reminderRepo.create({
      referenceType,
      referenceId,
      offsetDays,
      hour,
      minute,
      enabled: true,
    });
  }
}

export async function deleteRemindersForReference(
  reminderRepo: ReminderRepository,
  referenceType: ReminderReferenceType,
  referenceId: string
): Promise<void> {
  await reminderRepo.deleteByReference(referenceType, referenceId);
}
