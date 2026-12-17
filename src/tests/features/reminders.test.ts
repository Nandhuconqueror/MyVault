import { randomBytes } from 'node:crypto';

import { SqliteEventRepository } from '@/src/features/calendar/infrastructure/repositories/SqliteEventRepository';
import { SqliteDocumentRepository } from '@/src/features/documents/infrastructure/repositories/SqliteDocumentRepository';
import { SqlitePaymentRepository } from '@/src/features/payments/infrastructure/repositories/SqlitePaymentRepository';
import {
  reconcileNotifications,
  syncDefaultRemindersForReference,
} from '@/src/features/reminders/application/use-cases/reminderUseCases';
import { planScheduledReminders } from '@/src/features/reminders/domain/rules/reminderPlanner';
import { SqliteReminderRepository } from '@/src/features/reminders/infrastructure/repositories/SqliteReminderRepository';
import { runMigrations } from '@/src/infrastructure/database/migrations';
import {
  NotificationAdapter,
  NotificationPermissionState,
  ScheduleNotificationRequest,
} from '@/src/infrastructure/notifications/NotificationAdapter';
import { AesGcmEncryptionService } from '@/src/infrastructure/security/encryption/AesGcmEncryptionService';

import { InMemoryVaultKeyStore } from '../helpers/InMemoryVaultKeyStore';
import { NodeSqliteTestClient } from '../helpers/NodeSqliteTestClient';

class FakeNotificationAdapter implements NotificationAdapter {
  public permission: NotificationPermissionState = 'granted';
  public scheduled: (ScheduleNotificationRequest & { id: string })[] = [];
  private counter = 0;

  async configure(): Promise<void> {}
  async getPermissionStatus(): Promise<NotificationPermissionState> {
    return this.permission;
  }
  async requestPermission(): Promise<boolean> {
    return this.permission === 'granted';
  }
  async scheduleNotification(
    request: ScheduleNotificationRequest
  ): Promise<string> {
    const id = `os-notif-${++this.counter}`;
    this.scheduled.push({ ...request, id });
    return id;
  }
  async cancelNotification(notificationId: string): Promise<void> {
    this.scheduled = this.scheduled.filter((n) => n.id !== notificationId);
  }
  async cancelAllNotifications(): Promise<void> {
    this.scheduled = [];
  }
}

describe('Local Notification Engine', () => {
  let db: NodeSqliteTestClient;
  let reminders: SqliteReminderRepository;
  let payments: SqlitePaymentRepository;
  let documents: SqliteDocumentRepository;
  let events: SqliteEventRepository;
  let adapter: FakeNotificationAdapter;

  beforeEach(async () => {
    db = new NodeSqliteTestClient();
    await runMigrations(db);
    const keyStore = new InMemoryVaultKeyStore();
    const encryption = new AesGcmEncryptionService(
      keyStore,
      async (count) => new Uint8Array(randomBytes(count))
    );
    reminders = new SqliteReminderRepository(db);
    payments = new SqlitePaymentRepository(db);
    documents = new SqliteDocumentRepository(db, encryption);
    events = new SqliteEventRepository(db);
    adapter = new FakeNotificationAdapter();
  });

  afterEach(() => {
    db.close();
  });

  it('excludes paid payments, uses generic copy, and prevents duplicates on repeated reconciliation', async () => {
    const pendingPayment = await payments.create({
      title: 'Secret HDFC Card 9988',
      category: 'credit_card',
      amountMinor: 500000,
      dueDate: '2027-03-20',
      status: 'pending',
    });
    const paidPayment = await payments.create({
      title: 'Paid Bill',
      category: 'electricity',
      dueDate: '2027-03-25',
      status: 'paid',
    });

    await syncDefaultRemindersForReference(
      reminders,
      'payment',
      pendingPayment.id,
      [7, 1, 0]
    );
    await syncDefaultRemindersForReference(
      reminders,
      'payment',
      paidPayment.id,
      [1, 0]
    );

    const now = new Date('2027-03-01T08:00:00Z');
    const first = await reconcileNotifications(
      { reminders, payments, documents, events },
      adapter,
      now
    );
    expect(first.granted).toBe(true);
    expect(first.scheduledCount).toBe(3);

    // Ensure zero sensitive data in notification text
    for (const item of adapter.scheduled) {
      expect(item.title).toBe('Payment Reminder');
      expect(item.body).not.toContain('HDFC');
      expect(item.body).not.toContain('9988');
      expect(item.body).not.toContain('5000');
    }

    // Re-running reconciliation does not duplicate OS notifications
    const second = await reconcileNotifications(
      { reminders, payments, documents, events },
      adapter,
      now
    );
    expect(second.scheduledCount).toBe(3);
    expect(adapter.scheduled).toHaveLength(3);
  });

  it('handles permission-denied gracefully and caps at max scheduled notifications', async () => {
    adapter.permission = 'denied';
    const deniedResult = await reconcileNotifications(
      { reminders, payments, documents, events },
      adapter,
      new Date('2027-03-01T08:00:00Z')
    );
    expect(deniedResult).toEqual({ granted: false, scheduledCount: 0 });

    const ev = await events.create({
      title: 'Annual Event',
      eventType: 'birthday',
      eventDate: '2020-04-10',
      repeatsYearly: true,
    });
    const manyReminders = Array.from({ length: 70 }, (_, idx) => ({
      id: `rem-${idx}`,
      referenceType: 'event' as const,
      referenceId: ev.id,
      offsetDays: idx,
      hour: 9,
      minute: 0,
      enabled: true,
      notificationId: null,
      createdAt: '2027-01-01T00:00:00Z',
    }));

    const planned = planScheduledReminders(
      { reminders: manyReminders, payments: [], documents: [], events: [ev] },
      new Date('2027-01-01T00:00:00Z')
    );
    expect(planned).toHaveLength(60);
    expect(planned[0].fireAt.getTime()).toBeLessThan(
      planned[59].fireAt.getTime()
    );
  });
});
