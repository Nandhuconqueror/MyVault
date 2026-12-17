import { CalendarEvent } from '@/src/features/calendar/domain/entities/CalendarEvent';
import {
  buildCalendarMonthOccurrences,
  buildUpcomingAgenda,
  getNextOccurrenceDate,
  resolveEventDateForYear,
} from '@/src/features/calendar/domain/rules/eventRecurrence';
import { DocumentRecord } from '@/src/features/documents/domain/entities/Document';

const makeEvent = (overrides: Partial<CalendarEvent>): CalendarEvent => ({
  id: 'ev-1',
  title: 'Sample Event',
  eventType: 'birthday',
  eventDate: '2000-01-15',
  repeatsYearly: true,
  notes: null,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  ...overrides,
});

const makeDoc = (overrides: Partial<DocumentRecord>): DocumentRecord => ({
  id: 'doc-1',
  documentType: 'insurance',
  title: 'Vehicle Insurance',
  issuer: null,
  maskedReference: null,
  issueDate: null,
  expiryDate: '2027-02-20',
  encryptedFilePath: null,
  mimeType: null,
  notes: null,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  ...overrides,
});

describe('Calendar recurrence and month/agenda consistency', () => {
  it('resolves leap-day birthdays on Feb 28 in non-leap years and Feb 29 in leap years', () => {
    expect(resolveEventDateForYear('2000-02-29', true, 2026)).toBe('2026-02-28');
    expect(resolveEventDateForYear('2000-02-29', true, 2028)).toBe('2028-02-29');
    expect(resolveEventDateForYear('2026-05-10', false, 2027)).toBeNull();
  });

  it('computes next occurrence across year boundaries', () => {
    const janBirthday = makeEvent({ eventDate: '1995-01-05', repeatsYearly: true });
    expect(getNextOccurrenceDate(janBirthday, '2026-12-20')).toBe('2027-01-05');
  });

  it('shows consistent events and linked document expiries in month and agenda views', () => {
    const events = [
      makeEvent({
        id: 'ev-bday',
        title: 'Friend Birthday',
        eventDate: '2000-02-29',
        repeatsYearly: true,
      }),
    ];
    const docs = [makeDoc({ id: 'doc-ins', title: 'Car Insurance', expiryDate: '2027-02-20' })];

    const febMonth = buildCalendarMonthOccurrences(events, docs, 2027, 2);
    const agenda = buildUpcomingAgenda(events, docs, '2027-02-01');

    expect(febMonth.map((i) => i.occurrenceDate)).toEqual([
      '2027-02-20',
      '2027-02-28',
    ]);
    expect(agenda.map((i) => i.occurrenceDate)).toEqual([
      '2027-02-20',
      '2027-02-28',
    ]);
  });
});
