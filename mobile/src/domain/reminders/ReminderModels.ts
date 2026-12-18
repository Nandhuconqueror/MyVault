export type RecurrenceRule = 'NONE' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';

export interface ReminderInput {
  title: string;
  amount?: string;
  currency?: string;
  dueAtUtc: string; // ISO-8601 UTC
  timeZoneId: string; // IANA timezone
  recurrenceRule: RecurrenceRule;
  offsetMinutes: number[]; // e.g. [0, 1440, 4320]
}

export interface ReminderSummary {
  reminderId: string;
  title: string;
  amount?: string;
  currency?: string;
  dueAtUtc: string;
  timeZoneId: string;
  recurrenceRule: RecurrenceRule;
  offsetMinutes: number[];
  status: 'Active' | 'Completed' | 'Paused';
}

export function computeOffsetFireDatesUtc(dueAtUtcIso: string, offsetMinutes: number[]): Date[] {
  const dueMs = Date.parse(dueAtUtcIso);
  if (Number.isNaN(dueMs)) {
    throw new Error('Invalid due date.');
  }
  return offsetMinutes.map(m => new Date(dueMs - m * 60_000));
}

export function validateReminderInput(input: ReminderInput): void {
  if (!input.title.trim()) {
    throw new Error('Reminder title is required.');
  }
  if (Number.isNaN(Date.parse(input.dueAtUtc))) {
    throw new Error('Valid due date/time is required.');
  }
  if (!input.timeZoneId.trim()) {
    throw new Error('Timezone is required.');
  }
}
