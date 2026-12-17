import { randomBytes } from 'node:crypto';

import { SqliteEventRepository } from '@/src/features/calendar/infrastructure/repositories/SqliteEventRepository';
import { SqliteCardRepository } from '@/src/features/cards/infrastructure/repositories/SqliteCardRepository';
import { SqliteDocumentRepository } from '@/src/features/documents/infrastructure/repositories/SqliteDocumentRepository';
import { SqlitePaymentRepository } from '@/src/features/payments/infrastructure/repositories/SqlitePaymentRepository';
import { SqliteReminderRepository } from '@/src/features/reminders/infrastructure/repositories/SqliteReminderRepository';
import {
  clearAllLocalData,
  getSecuritySettings,
  setAppLockEnabled,
  setAppLockTimeout,
  shouldLockOnResume,
} from '@/src/features/settings/application/use-cases/securityUseCases';
import { SqliteSettingsRepository } from '@/src/features/settings/infrastructure/repositories/SqliteSettingsRepository';
import { runMigrations } from '@/src/infrastructure/database/migrations';
import {
  EncryptedFileStore,
  TemporaryPreviewHandle,
} from '@/src/infrastructure/files/EncryptedFileStore';
import {
  NotificationAdapter,
  NotificationPermissionState,
} from '@/src/infrastructure/notifications/NotificationAdapter';
import { AesGcmEncryptionService } from '@/src/infrastructure/security/encryption/AesGcmEncryptionService';

import { InMemoryVaultKeyStore } from '../helpers/InMemoryVaultKeyStore';
import { NodeSqliteTestClient } from '../helpers/NodeSqliteTestClient';

class FakeFileStore implements EncryptedFileStore {
  public cleared = false;
  async saveEncryptedFile(): Promise<string> {
    return 'blob.vault';
  }
  async readDecryptedBytes(): Promise<Uint8Array> {
    return new Uint8Array();
  }
  async createTemporaryPreviewFile(): Promise<TemporaryPreviewHandle> {
    return { uri: '', cleanup: () => {} };
  }
  async deleteEncryptedFile(): Promise<void> {}
  async clearAllFiles(): Promise<void> {
    this.cleared = true;
  }
}

class FakeNotifications implements NotificationAdapter {
  public cancelledAll = false;
  async configure(): Promise<void> {}
  async getPermissionStatus(): Promise<NotificationPermissionState> {
    return 'granted';
  }
  async requestPermission(): Promise<boolean> {
    return true;
  }
  async scheduleNotification(): Promise<string> {
    return 'id';
  }
  async cancelNotification(): Promise<void> {}
  async cancelAllNotifications(): Promise<void> {
    this.cancelledAll = true;
  }
}

describe('App Lock policy and full local data wipe', () => {
  let db: NodeSqliteTestClient;

  beforeEach(async () => {
    db = new NodeSqliteTestClient();
    await runMigrations(db);
  });

  afterEach(() => {
    db.close();
  });

  it('evaluates lock timeout policy on resume accurately', () => {
    expect(shouldLockOnResume(false, 1000, 999999, 0)).toBe(false);
    expect(shouldLockOnResume(true, null, 5000, 30)).toBe(true);
    expect(shouldLockOnResume(true, 1000, 15000, 30)).toBe(false);
    expect(shouldLockOnResume(true, 1000, 31000, 30)).toBe(true);
    expect(shouldLockOnResume(true, 1000, 1000, 0)).toBe(true);
  });

  it('persists security settings and wipes all local data and keys cleanly', async () => {
    const keyStore = new InMemoryVaultKeyStore();
    const encryption = new AesGcmEncryptionService(
      keyStore,
      async (count) => new Uint8Array(randomBytes(count))
    );
    const cards = new SqliteCardRepository(db, encryption);
    const documents = new SqliteDocumentRepository(db, encryption);
    const payments = new SqlitePaymentRepository(db);
    const events = new SqliteEventRepository(db);
    const reminders = new SqliteReminderRepository(db);
    const settings = new SqliteSettingsRepository(db);
    const fileStore = new FakeFileStore();
    const notifications = new FakeNotifications();

    await setAppLockEnabled(settings, true);
    await setAppLockTimeout(settings, 60);
    expect(await getSecuritySettings(settings)).toEqual({
      appLockEnabled: true,
      appLockTimeoutSeconds: 60,
    });

    await cards.create({ cardName: 'Test', cardType: 'credit' });
    await documents.create({ documentType: 'pan', title: 'PAN' });
    await payments.create({
      title: 'Bill',
      category: 'rent',
      dueDate: '2027-01-01',
    });
    await events.create({
      title: 'Bday',
      eventType: 'birthday',
      eventDate: '2000-01-01',
    });

    await clearAllLocalData({
      cards,
      documents,
      payments,
      events,
      reminders,
      settings,
      fileStore,
      notifications,
      keyStore,
    });

    expect(fileStore.cleared).toBe(true);
    expect(notifications.cancelledAll).toBe(true);
    expect(await cards.getAll()).toHaveLength(0);
    expect(await documents.getAll()).toHaveLength(0);
    expect(await payments.getAll()).toHaveLength(0);
    expect(await events.getAll()).toHaveLength(0);
    expect(await settings.getAll()).toHaveLength(0);
    expect(await keyStore.getKeyByVersion(1)).toBeNull();
  });
});
