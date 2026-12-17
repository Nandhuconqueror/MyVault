export type ReminderReferenceType = 'payment' | 'document' | 'event';

export interface Reminder {
  id: string;
  referenceType: ReminderReferenceType;
  referenceId: string;
  offsetDays: number;
  hour: number;
  minute: number;
  enabled: boolean;
  notificationId: string | null;
  createdAt: string;
}

export interface CreateReminderInput {
  referenceType: ReminderReferenceType;
  referenceId: string;
  offsetDays: number;
  hour: number;
  minute: number;
  enabled?: boolean;
  notificationId?: string | null;
}

export type UpdateReminderInput = Partial<
  Pick<Reminder, 'offsetDays' | 'hour' | 'minute' | 'enabled' | 'notificationId'>
>;
