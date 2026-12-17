import { randomBytes } from 'node:crypto';

import { SqliteEventRepository } from '@/src/features/calendar/infrastructure/repositories/SqliteEventRepository';
import { SqliteCardRepository } from '@/src/features/cards/infrastructure/repositories/SqliteCardRepository';
import { SqliteDocumentRepository } from '@/src/features/documents/infrastructure/repositories/SqliteDocumentRepository';
import { SqlitePaymentRepository } from '@/src/features/payments/infrastructure/repositories/SqlitePaymentRepository';
import { SqliteReminderRepository } from '@/src/features/reminders/infrastructure/repositories/SqliteReminderRepository';
import { SqliteSettingsRepository } from '@/src/features/settings/infrastructure/repositories/SqliteSettingsRepository';
import { runMigrations } from '@/src/infrastructure/database/migrations';
import { AesGcmEncryptionService } from '@/src/infrastructure/security/encryption/AesGcmEncryptionService';

import { InMemoryVaultKeyStore } from '../helpers/InMemoryVaultKeyStore';
import { NodeSqliteTestClient } from '../helpers/NodeSqliteTestClient';

describe('SQLite repositories CRUD', () => {
  let db: NodeSqliteTestClient;

  beforeEach(async () => {
    db = new NodeSqliteTestClient();
    await runMigrations(db);
  });

  afterEach(() => {
    db.close();
  });

  it('performs CRUD on cards with parameterized SQL', async () => {
    const keyStore = new InMemoryVaultKeyStore();
    const encryption = new AesGcmEncryptionService(
      keyStore,
      async (count) => new Uint8Array(randomBytes(count))
    );
    const repo = new SqliteCardRepository(db, encryption);
    const created = await repo.create({
      cardName: "Test'; DROP TABLE cards; --",
      bankName: 'Test Bank',
      cardType: 'credit',
      network: 'Visa',
      lastFourDigits: '1234',
      expiryMonth: 8,
      expiryYear: 2028,
      billingDay: 5,
      dueDay: 25,
      notes: 'Primary card',
    });

    expect(created.id).toBeTruthy();
    expect(created.cardName).toBe("Test'; DROP TABLE cards; --");

    const fetched = await repo.getById(created.id);
    expect(fetched).toEqual(created);

    const updated = await repo.update(created.id, {
      cardName: 'Updated Card',
      dueDay: 28,
    });
    expect(updated?.cardName).toBe('Updated Card');
    expect(updated?.dueDay).toBe(28);

    const all = await repo.getAll();
    expect(all).toHaveLength(1);

    const deleted = await repo.delete(created.id);
    expect(deleted).toBe(true);
    expect(await repo.getAll()).toHaveLength(0);
  });

  it('performs CRUD on documents', async () => {
    const keyStore = new InMemoryVaultKeyStore();
    const encryption = new AesGcmEncryptionService(
      keyStore,
      async (count) => new Uint8Array(randomBytes(count))
    );
    const repo = new SqliteDocumentRepository(db, encryption);
    const created = await repo.create({
      documentType: 'passport',
      title: 'Passport',
      issuer: 'Authority',
      maskedReference: 'XXXX-9999',
      issueDate: '2020-01-15',
      expiryDate: '2030-01-14',
    });

    const updated = await repo.update(created.id, { title: 'Updated Passport' });
    expect(updated?.title).toBe('Updated Passport');
    expect(await repo.getAll()).toHaveLength(1);

    expect(await repo.delete(created.id)).toBe(true);
    expect(await repo.getById(created.id)).toBeNull();
  });

  it('performs CRUD on payments and cascades payment_history on delete', async () => {
    const repo = new SqlitePaymentRepository(db);
    const payment = await repo.create({
      title: 'Electricity Bill',
      category: 'electricity',
      amountMinor: 150050,
      currency: 'INR',
      dueDate: '2027-01-15',
      recurrence: 'monthly',
    });

    const history = await repo.addHistoryEntry({
      paymentId: payment.id,
      amountMinor: 150050,
      paidDate: '2027-01-14T10:00:00.000Z',
      notes: 'Paid via UPI',
    });

    expect(history.paymentId).toBe(payment.id);
    expect(await repo.getHistoryByPaymentId(payment.id)).toHaveLength(1);

    const updated = await repo.update(payment.id, { status: 'paid' });
    expect(updated?.status).toBe('paid');

    expect(await repo.delete(payment.id)).toBe(true);
    expect(await repo.getHistoryByPaymentId(payment.id)).toHaveLength(0);
  });

  it('performs CRUD on events and reminders', async () => {
    const eventRepo = new SqliteEventRepository(db);
    const reminderRepo = new SqliteReminderRepository(db);

    const event = await eventRepo.create({
      title: 'Anniversary',
      eventType: 'anniversary',
      eventDate: '2027-05-20',
      repeatsYearly: true,
    });
    expect(event.repeatsYearly).toBe(true);

    const updatedEvent = await eventRepo.update(event.id, {
      repeatsYearly: false,
    });
    expect(updatedEvent?.repeatsYearly).toBe(false);

    const reminder = await reminderRepo.create({
      referenceType: 'event',
      referenceId: event.id,
      offsetDays: 1,
      hour: 9,
      minute: 0,
      enabled: true,
    });
    expect(reminder.enabled).toBe(true);

    const byRef = await reminderRepo.getByReference('event', event.id);
    expect(byRef).toHaveLength(1);

    await reminderRepo.deleteByReference('event', event.id);
    expect(await reminderRepo.getAll()).toHaveLength(0);

    expect(await eventRepo.delete(event.id)).toBe(true);
  });

  it('performs CRUD on app_settings', async () => {
    const settingsRepo = new SqliteSettingsRepository(db);

    await settingsRepo.set('themeMode', 'dark');
    expect(await settingsRepo.get('themeMode')).toBe('dark');

    await settingsRepo.set('themeMode', 'light');
    expect(await settingsRepo.get('themeMode')).toBe('light');

    expect(await settingsRepo.getAll()).toHaveLength(1);
    expect(await settingsRepo.delete('themeMode')).toBe(true);
    expect(await settingsRepo.get('themeMode')).toBeNull();
  });
});
