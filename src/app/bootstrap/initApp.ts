import * as Crypto from 'expo-crypto';

import { logger } from '@/src/core/logging/logger';
import { reconcileNotifications } from '@/src/features/reminders/application/use-cases/reminderUseCases';
import { ExpoBiometricAdapter } from '@/src/infrastructure/biometrics/ExpoBiometricAdapter';
import { ExpoSqliteClient } from '@/src/infrastructure/database/connection/ExpoSqliteClient';
import { runMigrations } from '@/src/infrastructure/database/migrations';
import { seedDevelopmentData } from '@/src/infrastructure/database/seed/devSeed';
import { ExpoEncryptedFileStore } from '@/src/infrastructure/files/ExpoEncryptedFileStore';
import { ExpoNotificationAdapter } from '@/src/infrastructure/notifications/ExpoNotificationAdapter';
import { AesGcmEncryptionService } from '@/src/infrastructure/security/encryption/AesGcmEncryptionService';
import { SecureStoreVaultKeyStore } from '@/src/infrastructure/security/keychain/SecureStoreVaultKeyStore';

import { AppContainer, createAppContainer } from '../container/AppContainer';

export async function initializeApp(): Promise<AppContainer> {
  const db = await ExpoSqliteClient.open();
  await runMigrations(db);

  const keyStore = new SecureStoreVaultKeyStore();
  const encryption = new AesGcmEncryptionService(keyStore, (count) =>
    Crypto.getRandomBytesAsync(count)
  );
  const fileStore = new ExpoEncryptedFileStore(encryption);
  const notifications = new ExpoNotificationAdapter();
  await notifications.configure();
  const biometrics = new ExpoBiometricAdapter();

  const container = createAppContainer(
    db,
    encryption,
    fileStore,
    notifications,
    biometrics,
    keyStore
  );

  if (__DEV__) {
    await seedDevelopmentData({
      cards: container.cards,
      documents: container.documents,
      payments: container.payments,
      events: container.events,
    });
  }

  await reconcileNotifications(
    {
      reminders: container.reminders,
      payments: container.payments,
      documents: container.documents,
      events: container.events,
    },
    notifications
  ).catch(() => {
    logger.warn('Bootstrap', 'Notification reconciliation skipped');
  });

  logger.info('Bootstrap', 'Application database initialized');
  return container;
}
