import { DatabaseClient } from '../connection/DatabaseClient';
import { Migration } from './types';

export const migration003EncryptedDocuments: Migration = {
  version: 3,
  name: '003_encrypted_documents',
  async up(db: DatabaseClient): Promise<void> {
    await db.execAsync(`
      DROP TABLE IF EXISTS documents;

      CREATE TABLE documents (
        id TEXT PRIMARY KEY NOT NULL,
        encryptedPayload TEXT NOT NULL,
        nonce TEXT NOT NULL,
        authTag TEXT NOT NULL,
        keyVersion INTEGER NOT NULL,
        encryptionVersion INTEGER NOT NULL,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      );
    `);
  },
};
