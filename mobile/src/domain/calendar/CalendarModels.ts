export type CalendarEventType = 'Birthday' | 'Anniversary' | 'Renewal' | 'Custom';
export type CalendarViewMode = 'month' | 'week' | 'agenda';

export interface CalendarEventInput {
  eventType: CalendarEventType;
  title: string;
  eventDate: string; // YYYY-MM-DD
  timeZoneId: string;
  recurrenceRule: 'YEARLY' | 'NONE';
  notes?: string;
}

export interface CalendarEventSummary {
  calendarEventId: string;
  eventType: CalendarEventType;
  title: string;
  eventDate: string; // YYYY-MM-DD
  timeZoneId: string;
  recurrenceRule: 'YEARLY' | 'NONE';
  notes?: string;
}

export interface ExpandedCalendarOccurrence {
  calendarEventId: string;
  eventType: CalendarEventType;
  title: string;
  occurrenceDate: string; // YYYY-MM-DD
  isRecurring: boolean;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function expandOccurrenceForYear(
  eventDate: string,
  targetYear: number,
  recurrenceRule: 'YEARLY' | 'NONE',
): string | null {
  const [origYearStr, monthStr, dayStr] = eventDate.split('-');
  const origYear = Number(origYearStr);
  const month = Number(monthStr);
  let day = Number(dayStr);

  if (targetYear < origYear) {
    return null;
  }

  if (recurrenceRule === 'NONE') {
    return targetYear === origYear ? eventDate : null;
  }

  // Handle Feb 29 in non-leap years -> Feb 28
  if (month === 2 && day === 29 && !isLeapYear(targetYear)) {
    day = 28;
  }

  return `${targetYear}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function filterEventsForRange(
  events: CalendarEventSummary[],
  startDate: string,
  endDate: string,
): ExpandedCalendarOccurrence[] {
  const startYear = Number(startDate.slice(0, 4));
  const endYear = Number(endDate.slice(0, 4));
  const out: ExpandedCalendarOccurrence[] = [];

  for (const ev of events) {
    for (let y = startYear; y <= endYear; y++) {
      const occ = expandOccurrenceForYear(ev.eventDate, y, ev.recurrenceRule);
      if (occ && occ >= startDate && occ <= endDate) {
        out.push({
          calendarEventId: ev.calendarEventId,
          eventType: ev.eventType,
          title: ev.title,
          occurrenceDate: occ,
          isRecurring: ev.recurrenceRule === 'YEARLY',
        });
      }
    }
  }

  return out.sort((a, b) => a.occurrenceDate.localeCompare(b.occurrenceDate));
}

export function validateCalendarEventInput(input: CalendarEventInput): void {
  if (!input.title.trim()) {
    throw new Error('Event title is required.');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.eventDate)) {
    throw new Error('Event date must be YYYY-MM-DD.');
  }
}
