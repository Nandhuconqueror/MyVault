import { FieldCryptoService } from '../crypto/FieldCryptoService';
import { EncryptedEnvelope } from '../crypto/types';
import { VaultKeyManager } from '../vault/VaultKeyManager';
import {
  CalendarEventInput,
  CalendarEventSummary,
  ExpandedCalendarOccurrence,
  filterEventsForRange,
  validateCalendarEventInput,
} from './CalendarModels';

export interface ICalendarSyncClient {
  createEvent(input: {
    calendarEventId: string;
    titleEnvelope: EncryptedEnvelope;
    notesEnvelope?: EncryptedEnvelope;
    eventType: string;
    eventDate: string;
    timeZoneId: string;
    recurrenceRule: string;
  }): Promise<void>;
  deleteEvent(calendarEventId: string): Promise<void>;
}

export class CalendarUseCases {
  private readonly events = new Map<string, CalendarEventSummary>();

  constructor(
    private readonly vaultKeys: VaultKeyManager,
    private readonly fieldCrypto: FieldCryptoService,
    private readonly generateUuid: () => string,
    private readonly syncClient?: ICalendarSyncClient,
  ) {}

  async addEvent(input: CalendarEventInput, keyVersion = 1): Promise<CalendarEventSummary> {
    validateCalendarEventInput(input);
    const dek = this.vaultKeys.getActiveDek();
    const calendarEventId = this.generateUuid();

    const titleEnvelope = await this.fieldCrypto.encryptJson(
      dek,
      keyVersion,
      { recordId: calendarEventId, fieldName: 'title', schemaVersion: 1, purpose: 'calendar' },
      { title: input.title.trim() },
    );

    const notesEnvelope = input.notes
      ? await this.fieldCrypto.encryptJson(
          dek,
          keyVersion,
          { recordId: calendarEventId, fieldName: 'notes', schemaVersion: 1, purpose: 'calendar' },
          { notes: input.notes.trim() },
        )
      : undefined;

    if (this.syncClient) {
      await this.syncClient.createEvent({
        calendarEventId,
        titleEnvelope,
        notesEnvelope,
        eventType: input.eventType,
        eventDate: input.eventDate,
        timeZoneId: input.timeZoneId,
        recurrenceRule: input.recurrenceRule,
      });
    }

    const summary: CalendarEventSummary = {
      calendarEventId,
      eventType: input.eventType,
      title: input.title.trim(),
      eventDate: input.eventDate,
      timeZoneId: input.timeZoneId,
      recurrenceRule: input.recurrenceRule,
      notes: input.notes?.trim() || undefined,
    };
    this.events.set(calendarEventId, summary);
    return summary;
  }

  listOccurrencesInRange(startDate: string, endDate: string): ExpandedCalendarOccurrence[] {
    return filterEventsForRange(Array.from(this.events.values()), startDate, endDate);
  }

  async deleteEvent(calendarEventId: string): Promise<void> {
    if (this.syncClient) {
      await this.syncClient.deleteEvent(calendarEventId);
    }
    this.events.delete(calendarEventId);
  }
}
