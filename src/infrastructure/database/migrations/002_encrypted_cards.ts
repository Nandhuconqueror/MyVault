import { DatabaseClient } from '../connection/DatabaseClient';
import { Migration } from './types';

export const migration002EncryptedCards: Migration = {
  version: 2,
  name: '002_encrypted_cards',
  async up(db: DatabaseClient): Promise<void> {
    await db.execAsync(`
      DROP TABLE IF EXISTS cards;

      CREATE TABLE cards (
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
