import { expandOccurrenceForYear } from '../src/domain/calendar/CalendarModels';
import { CalendarUseCases, ICalendarSyncClient } from '../src/domain/calendar/CalendarUseCases';
import { FieldCryptoService } from '../src/domain/crypto/FieldCryptoService';
import { IRandomBytesGenerator, ISecureKeyStore } from '../src/domain/vault/types';
import { VaultKeyManager } from '../src/domain/vault/VaultKeyManager';
import { SubtleAesGcmAdapter } from '../src/infrastructure/crypto/SubtleAesGcmAdapter';

class MemoryStore implements ISecureKeyStore {
  private m = new Map<string, string>();
  async setSecret(k: string, v: string) {
    this.m.set(k, v);
  }
  async getSecret(k: string) {
    return this.m.get(k) ?? null;
  }
  async deleteSecret(k: string) {
    this.m.delete(k);
  }
}

class SeqRng implements IRandomBytesGenerator {
  private seed = 13;
  generateBytes(length: number): Uint8Array {
    const out = new Uint8Array(length);
    for (let i = 0; i < length; i++) out[i] = (this.seed + i) % 256;
    this.seed += 11;
    return out;
  }
}

describe('CalendarModels & CalendarUseCases', () => {
  it('handles Feb 29 leap-year annual recurrence accurately', () => {
    expect(expandOccurrenceForYear('2024-02-29', 2025, 'YEARLY')).toBe('2025-02-28');
    expect(expandOccurrenceForYear('2024-02-29', 2028, 'YEARLY')).toBe('2028-02-29');
    expect(expandOccurrenceForYear('2024-02-29', 2023, 'YEARLY')).toBeNull();
    expect(expandOccurrenceForYear('2026-06-15', 2027, 'NONE')).toBeNull();
  });

  it('encrypts event title/notes before sync and expands annual occurrences in range', async () => {
    const store = new MemoryStore();
    const vaultKeys = new VaultKeyManager(store, new SeqRng(), async (p, s) => `${p}:${s}`);
    await vaultKeys.initializeVault('123456');

    const syncedTitles: string[] = [];
    const syncClient: ICalendarSyncClient = {
      createEvent: async ev => {
        syncedTitles.push(ev.titleEnvelope.ciphertextBase64);
      },
      deleteEvent: async () => {},
    };

    let seq = 1;
    const cal = new CalendarUseCases(
      vaultKeys,
      new FieldCryptoService(new SubtleAesGcmAdapter()),
      () => `ev-${seq++}`,
      syncClient,
    );

    await cal.addEvent({
      eventType: 'Birthday',
      title: 'Mom Birthday',
      eventDate: '1975-05-12',
      timeZoneId: 'Asia/Kolkata',
      recurrenceRule: 'YEARLY',
      notes: 'Buy flowers',
    });

    await cal.addEvent({
      eventType: 'Renewal',
      title: 'Passport Renewal',
      eventDate: '2026-12-28',
      timeZoneId: 'Asia/Kolkata',
      recurrenceRule: 'NONE',
    });

    expect(syncedTitles[0]).not.toContain('Mom Birthday');

    const range2026 = cal.listOccurrencesInRange('2026-01-01', '2026-12-31');
    expect(range2026).toHaveLength(2);
    expect(range2026[0].occurrenceDate).toBe('2026-05-12');
    expect(range2026[1].occurrenceDate).toBe('2026-12-28');

    const range2027 = cal.listOccurrencesInRange('2027-01-01', '2027-12-31');
    expect(range2027).toHaveLength(1);
    expect(range2027[0].title).toBe('Mom Birthday');
    expect(range2027[0].occurrenceDate).toBe('2027-05-12');
  });
});
