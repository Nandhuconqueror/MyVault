import { FieldCryptoService } from '../crypto/FieldCryptoService';
import { EncryptedEnvelope } from '../crypto/types';
import { VaultKeyManager } from '../vault/VaultKeyManager';
import {
  computeOffsetFireDatesUtc,
  ReminderInput,
  ReminderSummary,
  validateReminderInput,
} from './ReminderModels';

export const GENERIC_NOTIFICATION_BODY = 'You have a reminder.';

export interface ILocalNotificationScheduler {
  scheduleReminderNotification(input: {
    notificationId: string;
    reminderId: string;
    fireAtUtc: Date;
    title: string;
    body: string;
  }): Promise<void>;
  cancelReminderNotifications(reminderId: string): Promise<void>;
}

export interface IReminderSyncClient {
  createReminder(input: {
    reminderId: string;
    titleEnvelope: EncryptedEnvelope;
    amountEnvelope?: EncryptedEnvelope;
    dueAtUtc: string;
    timeZoneId: string;
    recurrenceRule: string;
    offsetMinutes: number[];
  }): Promise<void>;
  completeReminder(reminderId: string): Promise<{ dueAtUtc: string; status: 'Active' | 'Completed' }>;
  snoozeReminder(reminderId: string, snoozeUntilUtc: string): Promise<void>;
  deleteReminder(reminderId: string): Promise<void>;
}

export class ReminderUseCases {
  private readonly store = new Map<string, ReminderSummary>();

  constructor(
    private readonly vaultKeys: VaultKeyManager,
    private readonly fieldCrypto: FieldCryptoService,
    private readonly localNotifications: ILocalNotificationScheduler,
    private readonly generateUuid: () => string,
    private readonly syncClient?: IReminderSyncClient,
  ) {}

  async createReminder(input: ReminderInput, keyVersion = 1): Promise<ReminderSummary> {
    validateReminderInput(input);
    const dek = this.vaultKeys.getActiveDek();
    const reminderId = this.generateUuid();

    const titleEnvelope = await this.fieldCrypto.encryptJson(
      dek,
      keyVersion,
      { recordId: reminderId, fieldName: 'title', schemaVersion: 1, purpose: 'reminder' },
      { title: input.title.trim() },
    );

    const amountEnvelope = input.amount
      ? await this.fieldCrypto.encryptJson(
          dek,
          keyVersion,
          { recordId: reminderId, fieldName: 'amount', schemaVersion: 1, purpose: 'reminder' },
          { amount: input.amount.trim(), currency: input.currency ?? 'INR' },
        )
      : undefined;

    if (this.syncClient) {
      await this.syncClient.createReminder({
        reminderId,
        titleEnvelope,
        amountEnvelope,
        dueAtUtc: input.dueAtUtc,
        timeZoneId: input.timeZoneId,
        recurrenceRule: input.recurrenceRule,
        offsetMinutes: input.offsetMinutes,
      });
    }

    const fireDates = computeOffsetFireDatesUtc(input.dueAtUtc, input.offsetMinutes);
    for (let i = 0; i < fireDates.length; i++) {
      await this.localNotifications.scheduleReminderNotification({
        notificationId: `${reminderId}:${i}`,
        reminderId,
        fireAtUtc: fireDates[i],
        title: 'MyVault',
        body: GENERIC_NOTIFICATION_BODY,
      });
    }

    const summary: ReminderSummary = {
      reminderId,
      title: input.title.trim(),
      amount: input.amount?.trim(),
      currency: input.currency ?? 'INR',
      dueAtUtc: input.dueAtUtc,
      timeZoneId: input.timeZoneId,
      recurrenceRule: input.recurrenceRule,
      offsetMinutes: input.offsetMinutes,
      status: 'Active',
    };
    this.store.set(reminderId, summary);
    return summary;
  }

  async completeReminder(reminderId: string): Promise<ReminderSummary> {
    const existing = this.store.get(reminderId);
    if (!existing) throw new Error('Reminder not found.');

    await this.localNotifications.cancelReminderNotifications(reminderId);

    let nextStatus: 'Active' | 'Completed' = existing.recurrenceRule === 'NONE' ? 'Completed' : 'Active';
    let nextDue = existing.dueAtUtc;

    if (this.syncClient) {
      const res = await this.syncClient.completeReminder(reminderId);
      nextStatus = res.status;
      nextDue = res.dueAtUtc;
    }

    const updated: ReminderSummary = { ...existing, dueAtUtc: nextDue, status: nextStatus };
    this.store.set(reminderId, updated);
    return updated;
  }

  async snoozeReminder(reminderId: string, snoozeUntilUtc: string): Promise<void> {
    const existing = this.store.get(reminderId);
    if (!existing) throw new Error('Reminder not found.');

    await this.localNotifications.cancelReminderNotifications(reminderId);
    await this.localNotifications.scheduleReminderNotification({
      notificationId: `${reminderId}:snooze`,
      reminderId,
      fireAtUtc: new Date(snoozeUntilUtc),
      title: 'MyVault',
      body: GENERIC_NOTIFICATION_BODY,
    });

    if (this.syncClient) {
      await this.syncClient.snoozeReminder(reminderId, snoozeUntilUtc);
    }
  }

  async deleteReminder(reminderId: string): Promise<void> {
    await this.localNotifications.cancelReminderNotifications(reminderId);
    if (this.syncClient) {
      await this.syncClient.deleteReminder(reminderId);
    }
    this.store.delete(reminderId);
  }
}
