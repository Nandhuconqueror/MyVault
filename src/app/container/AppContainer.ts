import { EventRepository } from '@/src/features/calendar/domain/repositories/EventRepository';
import { SqliteEventRepository } from '@/src/features/calendar/infrastructure/repositories/SqliteEventRepository';
import { CardRepository } from '@/src/features/cards/domain/repositories/CardRepository';
import { SqliteCardRepository } from '@/src/features/cards/infrastructure/repositories/SqliteCardRepository';
import { DocumentRepository } from '@/src/features/documents/domain/repositories/DocumentRepository';
import { SqliteDocumentRepository } from '@/src/features/documents/infrastructure/repositories/SqliteDocumentRepository';
import { PaymentRepository } from '@/src/features/payments/domain/repositories/PaymentRepository';
import { SqlitePaymentRepository } from '@/src/features/payments/infrastructure/repositories/SqlitePaymentRepository';
import { ReminderRepository } from '@/src/features/reminders/domain/repositories/ReminderRepository';
import { SqliteReminderRepository } from '@/src/features/reminders/infrastructure/repositories/SqliteReminderRepository';
import { SettingsRepository } from '@/src/features/settings/application/repositories/SettingsRepository';
import { SqliteSettingsRepository } from '@/src/features/settings/infrastructure/repositories/SqliteSettingsRepository';
import { DatabaseClient } from '@/src/infrastructure/database/connection/DatabaseClient';
import { BiometricAdapter } from '@/src/infrastructure/biometrics/BiometricAdapter';
import { EncryptedFileStore } from '@/src/infrastructure/files/EncryptedFileStore';
import { NotificationAdapter } from '@/src/infrastructure/notifications/NotificationAdapter';
import { EncryptionService } from '@/src/infrastructure/security/encryption/EncryptionService';
import { VaultKeyStore } from '@/src/infrastructure/security/keychain/VaultKeyStore';

export interface AppContainer {
  cards: CardRepository;
  documents: DocumentRepository;
  payments: PaymentRepository;
  events: EventRepository;
  reminders: ReminderRepository;
  settings: SettingsRepository;
  fileStore: EncryptedFileStore;
  notifications: NotificationAdapter;
  biometrics: BiometricAdapter;
  keyStore: VaultKeyStore;
}

export function createAppContainer(
  db: DatabaseClient,
  encryption: EncryptionService,
  fileStore: EncryptedFileStore,
  notifications: NotificationAdapter,
  biometrics: BiometricAdapter,
  keyStore: VaultKeyStore
): AppContainer {
  return {
    cards: new SqliteCardRepository(db, encryption),
    documents: new SqliteDocumentRepository(db, encryption),
    payments: new SqlitePaymentRepository(db),
    events: new SqliteEventRepository(db),
    reminders: new SqliteReminderRepository(db),
    settings: new SqliteSettingsRepository(db),
    fileStore,
    notifications,
    biometrics,
    keyStore,
  };
}
