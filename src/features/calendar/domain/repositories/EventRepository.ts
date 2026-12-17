import {
  CalendarEvent,
  CreateEventInput,
  UpdateEventInput,
} from '../entities/CalendarEvent';

export interface EventRepository {
  getAll(): Promise<CalendarEvent[]>;
  getById(id: string): Promise<CalendarEvent | null>;
  create(input: CreateEventInput): Promise<CalendarEvent>;
  update(id: string, input: UpdateEventInput): Promise<CalendarEvent | null>;
  delete(id: string): Promise<boolean>;
  deleteAll(): Promise<void>;
}
