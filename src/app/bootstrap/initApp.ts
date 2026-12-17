import * as Crypto from 'expo-crypto';

import { logger } from '@/src/core/logging/logger';
import { ExpoSqliteClient } from '@/src/infrastructure/database/connection/ExpoSqliteClient';
import { runMigrations } from '@/src/infrastructure/database/migrations';
import { seedDevelopmentData } from '@/src/infrastructure/database/seed/devSeed';
import { ExpoEncryptedFileStore } from '@/src/infrastructure/files/ExpoEncryptedFileStore';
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
  const container = createAppContainer(db, encryption, fileStore);

  if (__DEV__) {
    await seedDevelopmentData({
      cards: container.cards,
      documents: container.documents,
      payments: container.payments,
      events: container.events,
    });
  }

  logger.info('Bootstrap', 'Application database initialized');
  return container;
}
