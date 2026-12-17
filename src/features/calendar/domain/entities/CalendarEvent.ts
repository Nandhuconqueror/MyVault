export type EventType =
  | 'birthday'
  | 'anniversary'
  | 'appointment'
  | 'renewal'
  | 'custom';

export interface CalendarEvent {
  id: string;
  title: string;
  eventType: EventType;
  eventDate: string;
  repeatsYearly: boolean;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateEventInput {
  title: string;
  eventType: EventType;
  eventDate: string;
  repeatsYearly?: boolean;
  notes?: string | null;
}

export type UpdateEventInput = Partial<CreateEventInput>;
