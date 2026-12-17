import { format } from 'date-fns';

import { DocumentRepository } from '@/src/features/documents/domain/repositories/DocumentRepository';

import {
  CalendarEvent,
  CreateEventInput,
  UpdateEventInput,
} from '../../domain/entities/CalendarEvent';
import { EventRepository } from '../../domain/repositories/EventRepository';
import {
  buildCalendarMonthOccurrences,
  buildUpcomingAgenda,
  CalendarOccurrence,
} from '../../domain/rules/eventRecurrence';

export interface CalendarOverview {
  todayIso: string;
  monthItems: CalendarOccurrence[];
  todayItems: CalendarOccurrence[];
  upcomingAgenda: CalendarOccurrence[];
}

export async function getCalendarOverview(
  eventRepo: EventRepository,
  documentRepo: DocumentRepository,
  year: number,
  month: number,
  referenceDate: Date = new Date()
): Promise<CalendarOverview> {
  const [events, documents] = await Promise.all([
    eventRepo.getAll(),
    documentRepo.getAll(),
  ]);

  const todayIso = format(referenceDate, 'yyyy-MM-dd');
  const monthItems = buildCalendarMonthOccurrences(
    events,
    documents,
    year,
    month
  );
  const upcomingAgenda = buildUpcomingAgenda(events, documents, todayIso);
  const todayItems = upcomingAgenda.filter(
    (item) => item.occurrenceDate === todayIso
  );

  return {
    todayIso,
    monthItems,
    todayItems,
    upcomingAgenda,
  };
}

export async function getEventById(
  repo: EventRepository,
  id: string
): Promise<CalendarEvent | null> {
  return repo.getById(id);
}

export async function createEvent(
  repo: EventRepository,
  input: CreateEventInput
): Promise<CalendarEvent> {
  return repo.create(input);
}

export async function updateEvent(
  repo: EventRepository,
  id: string,
  input: UpdateEventInput
): Promise<CalendarEvent | null> {
  return repo.update(id, input);
}

export async function deleteEvent(
  repo: EventRepository,
  id: string
): Promise<boolean> {
  return repo.delete(id);
}
