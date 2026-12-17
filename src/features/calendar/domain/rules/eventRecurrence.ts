import { DocumentRecord } from '@/src/features/documents/domain/entities/Document';

import { CalendarEvent, EventType } from '../entities/CalendarEvent';

export const EVENT_TYPES: { value: EventType; label: string }[] = [
  { value: 'birthday', label: 'Birthday' },
  { value: 'anniversary', label: 'Anniversary' },
  { value: 'renewal', label: 'Renewal' },
  { value: 'appointment', label: 'Appointment' },
  { value: 'custom', label: 'Custom' },
];

export function getEventTypeLabel(type: EventType): string {
  return EVENT_TYPES.find((item) => item.value === type)?.label ?? 'Custom';
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  switch (month) {
    case 2:
      return isLeapYear(year) ? 29 : 28;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    default:
      return 31;
  }
}

export function parseDateOnly(dateStr: string): {
  year: number;
  month: number;
  day: number;
} {
  const [y, m, d] = dateStr.split('-').map(Number);
  return { year: y, month: m, day: d };
}

export function formatDateOnly(
  year: number,
  month: number,
  day: number
): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Resolves an event's date in a given target year using date-only arithmetic.
 * Leap-day policy: Feb 29 recurring events occur on Feb 28 in non-leap years.
 */
export function resolveEventDateForYear(
  eventDate: string,
  repeatsYearly: boolean,
  targetYear: number
): string | null {
  const { year, month, day } = parseDateOnly(eventDate);

  if (!repeatsYearly) {
    return year === targetYear ? eventDate : null;
  }

  if (targetYear < year) {
    return null;
  }

  const resolvedDay =
    month === 2 && day === 29 && !isLeapYear(targetYear) ? 28 : day;

  return formatDateOnly(targetYear, month, resolvedDay);
}

/**
 * Finds the next occurrence on or after todayIso, handling year boundaries.
 */
export function getNextOccurrenceDate(
  event: Pick<CalendarEvent, 'eventDate' | 'repeatsYearly'>,
  todayIso: string
): string | null {
  const { year: todayYear } = parseDateOnly(todayIso);

  if (!event.repeatsYearly) {
    return event.eventDate >= todayIso ? event.eventDate : null;
  }

  const thisYearDate = resolveEventDateForYear(
    event.eventDate,
    true,
    todayYear
  );
  if (thisYearDate && thisYearDate >= todayIso) {
    return thisYearDate;
  }

  return resolveEventDateForYear(event.eventDate, true, todayYear + 1);
}

export interface CalendarOccurrence {
  id: string;
  source: 'event' | 'document_expiry';
  sourceId: string;
  title: string;
  categoryLabel: string;
  occurrenceDate: string;
  repeatsYearly: boolean;
}

export function buildCalendarMonthOccurrences(
  events: CalendarEvent[],
  documents: DocumentRecord[],
  year: number,
  month: number
): CalendarOccurrence[] {
  const monthPrefix = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-`;
  const items: CalendarOccurrence[] = [];

  for (const event of events) {
    const resolved = resolveEventDateForYear(
      event.eventDate,
      event.repeatsYearly,
      year
    );
    if (resolved && resolved.startsWith(monthPrefix)) {
      items.push({
        id: `event:${event.id}:${resolved}`,
        source: 'event',
        sourceId: event.id,
        title: event.title,
        categoryLabel: getEventTypeLabel(event.eventType),
        occurrenceDate: resolved,
        repeatsYearly: event.repeatsYearly,
      });
    }
  }

  for (const doc of documents) {
    if (doc.expiryDate && doc.expiryDate.startsWith(monthPrefix)) {
      items.push({
        id: `doc:${doc.id}:${doc.expiryDate}`,
        source: 'document_expiry',
        sourceId: doc.id,
        title: `${doc.title} Expiry`,
        categoryLabel: 'Document Renewal',
        occurrenceDate: doc.expiryDate,
        repeatsYearly: false,
      });
    }
  }

  return items.sort((a, b) =>
    a.occurrenceDate.localeCompare(b.occurrenceDate)
  );
}

export function buildUpcomingAgenda(
  events: CalendarEvent[],
  documents: DocumentRecord[],
  todayIso: string
): CalendarOccurrence[] {
  const items: CalendarOccurrence[] = [];

  for (const event of events) {
    const nextDate = getNextOccurrenceDate(event, todayIso);
    if (nextDate) {
      items.push({
        id: `event:${event.id}:${nextDate}`,
        source: 'event',
        sourceId: event.id,
        title: event.title,
        categoryLabel: getEventTypeLabel(event.eventType),
        occurrenceDate: nextDate,
        repeatsYearly: event.repeatsYearly,
      });
    }
  }

  for (const doc of documents) {
    if (doc.expiryDate && doc.expiryDate >= todayIso) {
      items.push({
        id: `doc:${doc.id}:${doc.expiryDate}`,
        source: 'document_expiry',
        sourceId: doc.id,
        title: `${doc.title} Expiry`,
        categoryLabel: 'Document Renewal',
        occurrenceDate: doc.expiryDate,
        repeatsYearly: false,
      });
    }
  }

  return items.sort((a, b) =>
    a.occurrenceDate.localeCompare(b.occurrenceDate)
  );
}
