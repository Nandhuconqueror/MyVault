import { FieldCryptoService } from '../src/domain/crypto/FieldCryptoService';
import {
  GENERIC_NOTIFICATION_BODY,
  ILocalNotificationScheduler,
  IReminderSyncClient,
  ReminderUseCases,
} from '../src/domain/reminders/ReminderUseCases';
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
  private seed = 9;
  generateBytes(length: number): Uint8Array {
    const out = new Uint8Array(length);
    for (let i = 0; i < length; i++) out[i] = (this.seed + i) % 256;
    this.seed += 17;
    return out;
  }
}

describe('ReminderUseCases', () => {
  it('encrypts title/amount, schedules generic local notifications, and handles complete/snooze/delete', async () => {
    const store = new MemoryStore();
    const vaultKeys = new VaultKeyManager(store, new SeqRng(), async (p, s) => `${p}:${s}`);
    await vaultKeys.initializeVault('123456');

    const scheduled: Array<{ notificationId: string; body: string; fireAtUtc: Date }> = [];
    const cancelled: string[] = [];

    const localNotifications: ILocalNotificationScheduler = {
      scheduleReminderNotification: async n => {
        scheduled.push({ notificationId: n.notificationId, body: n.body, fireAtUtc: n.fireAtUtc });
      },
      cancelReminderNotifications: async id => {
        cancelled.push(id);
      },
    };

    const syncedPayloads: string[] = [];
    const syncClient: IReminderSyncClient = {
      createReminder: async r => {
        syncedPayloads.push(r.titleEnvelope.ciphertextBase64);
      },
      completeReminder: async () => ({
        dueAtUtc: '2027-01-25T09:00:00Z',
        status: 'Active',
      }),
      snoozeReminder: async () => {},
      deleteReminder: async () => {},
    };

    const reminders = new ReminderUseCases(
      vaultKeys,
      new FieldCryptoService(new SubtleAesGcmAdapter()),
      localNotifications,
      () => 'rem-1',
      syncClient,
    );

    const created = await reminders.createReminder({
      title: 'HDFC Credit Card Bill',
      amount: '15400',
      currency: 'INR',
      dueAtUtc: '2026-12-25T09:00:00Z',
      timeZoneId: 'Asia/Kolkata',
      recurrenceRule: 'MONTHLY',
      offsetMinutes: [0, 1440],
    });

    expect(created.reminderId).toBe('rem-1');
    expect(syncedPayloads[0]).not.toContain('HDFC');
    expect(scheduled).toHaveLength(2);
    expect(scheduled.every(s => s.body === GENERIC_NOTIFICATION_BODY)).toBe(true);

    await reminders.snoozeReminder('rem-1', '2026-12-26T09:00:00Z');
    expect(cancelled).toContain('rem-1');
    expect(scheduled).toHaveLength(3);

    const completed = await reminders.completeReminder('rem-1');
    expect(completed.dueAtUtc).toBe('2027-01-25T09:00:00Z');
    expect(completed.status).toBe('Active');

    await reminders.deleteReminder('rem-1');
  });
});
