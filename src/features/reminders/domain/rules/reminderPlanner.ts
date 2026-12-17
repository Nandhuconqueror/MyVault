import { format } from 'date-fns';

import { CalendarEvent } from '@/src/features/calendar/domain/entities/CalendarEvent';
import {
  getNextOccurrenceDate,
  parseDateOnly,
} from '@/src/features/calendar/domain/rules/eventRecurrence';
import { DocumentRecord } from '@/src/features/documents/domain/entities/Document';
import { Payment } from '@/src/features/payments/domain/entities/Payment';

import {
  Reminder,
  ReminderReferenceType,
} from '../entities/Reminder';

export const DEFAULT_REMINDER_HOUR = 9;
export const DEFAULT_REMINDER_MINUTE = 0;
export const MAX_SCHEDULED_NOTIFICATIONS = 60;

export interface PlannedNotification {
  reminderId: string;
  referenceType: ReminderReferenceType;
  referenceId: string;
  fireAt: Date;
  title: string;
  body: string;
}

export function computeReminderFireDate(
  targetDateOnly: string,
  offsetDays: number,
  hour: number,
  minute: number
): Date {
  const { year, month, day } = parseDateOnly(targetDateOnly);
  const utc = new Date(Date.UTC(year, month - 1, day - offsetDays));
  return new Date(
    utc.getUTCFullYear(),
    utc.getUTCMonth(),
    utc.getUTCDate(),
    hour,
    minute,
    0,
    0
  );
}

/**
 * Generates generic, privacy-preserving notification copy.
 * Never includes card numbers, government IDs, document contents, or amounts.
 */
export function buildPrivacySafeNotificationCopy(
  referenceType: ReminderReferenceType,
  offsetDays: number
): { title: string; body: string } {
  const timing = offsetDays === 0 ? 'today' : 'soon';

  switch (referenceType) {
    case 'payment':
      return {
        title: 'Payment Reminder',
        body: `You have a scheduled payment due ${timing}. Open MyVault to review.`,
      };
    case 'document':
      return {
        title: 'Document Renewal Reminder',
        body: 'A stored document is nearing expiry. Open MyVault to review.',
      };
    case 'event':
      return {
        title: 'Calendar Reminder',
        body: `You have an important date ${timing}. Open MyVault to view.`,
      };
  }
}

export function planScheduledReminders(
  input: {
    reminders: Reminder[];
    payments: Payment[];
    documents: DocumentRecord[];
    events: CalendarEvent[];
  },
  now: Date = new Date(),
  maxNotifications: number = MAX_SCHEDULED_NOTIFICATIONS
): PlannedNotification[] {
  const todayIso = format(now, 'yyyy-MM-dd');

  const paymentMap = new Map(input.payments.map((p) => [p.id, p]));
  const documentMap = new Map(input.documents.map((d) => [d.id, d]));
  const eventMap = new Map(input.events.map((e) => [e.id, e]));

  const candidates: PlannedNotification[] = [];

  for (const reminder of input.reminders) {
    if (!reminder.enabled) {
      continue;
    }

    let targetDateOnly: string | null = null;

    if (reminder.referenceType === 'payment') {
      const payment = paymentMap.get(reminder.referenceId);
      if (payment && payment.status === 'pending') {
        targetDateOnly = payment.dueDate;
      }
    } else if (reminder.referenceType === 'document') {
      const doc = documentMap.get(reminder.referenceId);
      if (doc && doc.expiryDate) {
        targetDateOnly = doc.expiryDate;
      }
    } else if (reminder.referenceType === 'event') {
      const event = eventMap.get(reminder.referenceId);
      if (event) {
        targetDateOnly = getNextOccurrenceDate(event, todayIso);
      }
    }

    if (!targetDateOnly) {
      continue;
    }

    const fireAt = computeReminderFireDate(
      targetDateOnly,
      reminder.offsetDays,
      reminder.hour,
      reminder.minute
    );

    if (fireAt.getTime() <= now.getTime()) {
      continue;
    }

    const copy = buildPrivacySafeNotificationCopy(
      reminder.referenceType,
      reminder.offsetDays
    );

    candidates.push({
      reminderId: reminder.id,
      referenceType: reminder.referenceType,
      referenceId: reminder.referenceId,
      fireAt,
      title: copy.title,
      body: copy.body,
    });
  }

  candidates.sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime());
  return candidates.slice(0, maxNotifications);
}
