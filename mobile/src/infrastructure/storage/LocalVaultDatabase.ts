import { assertNoProhibitedFields } from '../../domain/crypto/prohibitedFields';
import { EncryptedEnvelope, KEY_LENGTH_BYTES } from '../../domain/crypto/types';

export const LOCAL_SCHEMA_VERSION = 1;

export const LOCAL_SQLCIPHER_DDL: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS LocalSchemaVersion (Version INTEGER PRIMARY KEY NOT NULL, AppliedAtUtc TEXT NOT NULL);`,
  `CREATE TABLE IF NOT EXISTS LocalVaultItems (
    VaultItemId TEXT PRIMARY KEY NOT NULL,
    ItemType TEXT NOT NULL,
    Category TEXT NOT NULL,
    DisplayName TEXT,
    EncryptedPayload TEXT NOT NULL,
    Nonce TEXT NOT NULL,
    AuthTag TEXT NOT NULL,
    Algorithm TEXT NOT NULL,
    KeyVersion INTEGER NOT NULL,
    SchemaVersion INTEGER NOT NULL,
    MaskedIdentifier TEXT,
    LastFour TEXT,
    ExpiryDate TEXT,
    UpdatedAtUtc TEXT NOT NULL,
    ArchivedAtUtc TEXT,
    DeletedAtUtc TEXT
  );`,
  `CREATE TABLE IF NOT EXISTS LocalAttachments (
    AttachmentId TEXT PRIMARY KEY NOT NULL,
    VaultItemId TEXT NOT NULL,
    LocalMvaultPath TEXT NOT NULL,
    ContentType TEXT NOT NULL,
    EncryptedSizeBytes INTEGER NOT NULL,
    KeyVersion INTEGER NOT NULL,
    CreatedAtUtc TEXT NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS LocalReminders (
    ReminderId TEXT PRIMARY KEY NOT NULL,
    TitleCiphertext TEXT NOT NULL,
    AmountCiphertext TEXT,
    DueAtUtc TEXT NOT NULL,
    TimeZoneId TEXT NOT NULL,
    RecurrenceRule TEXT,
    Status TEXT NOT NULL,
    NextFireAtUtc TEXT,
    UpdatedAtUtc TEXT NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS LocalCalendarEvents (
    CalendarEventId TEXT PRIMARY KEY NOT NULL,
    TitleCiphertext TEXT NOT NULL,
    NotesCiphertext TEXT,
    EventType TEXT NOT NULL,
    EventDate TEXT NOT NULL,
    TimeZoneId TEXT NOT NULL,
    RecurrenceRule TEXT,
    UpdatedAtUtc TEXT NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS SyncQueue (
    OperationId TEXT PRIMARY KEY NOT NULL,
    EntityType TEXT NOT NULL,
    EntityId TEXT NOT NULL,
    Operation TEXT NOT NULL,
    PayloadJson TEXT NOT NULL,
    CreatedAtUtc TEXT NOT NULL,
    RetryCount INTEGER NOT NULL DEFAULT 0
  );`,
];

export interface LocalVaultItemRow {
  vaultItemId: string;
  itemType: 'Card' | 'IdentityDocument' | 'Other';
  category: string;
  displayName?: string | null;
  envelope: EncryptedEnvelope;
  maskedIdentifier?: string | null;
  lastFour?: string | null;
  expiryDate?: string | null;
  updatedAtUtc: string;
  archivedAtUtc?: string | null;
  deletedAtUtc?: string | null;
}

export interface ISqlCipherConnection {
  open(databaseKey: Uint8Array): Promise<void>;
  execute(sql: string, params?: unknown[]): Promise<void>;
  close(): Promise<void>;
}

/**
 * Coordinates SQLCipher-encrypted local cache operations and enforces that
 * only encrypted envelopes (never plaintext sensitive fields) are persisted.
 */
export class LocalVaultStorage {
  private isOpen = false;
  private readonly memoryItems = new Map<string, LocalVaultItemRow>();

  constructor(private readonly connection?: ISqlCipherConnection) {}

  async open(sqlCipherKey: Uint8Array): Promise<void> {
    if (sqlCipherKey.length !== KEY_LENGTH_BYTES) {
      throw new Error('SQLCipher database key must be 256 bits.');
    }
    if (this.connection) {
      await this.connection.open(sqlCipherKey);
      for (const ddl of LOCAL_SQLCIPHER_DDL) {
        await this.connection.execute(ddl);
      }
    }
    this.isOpen = true;
  }

  async upsertVaultItem(row: LocalVaultItemRow): Promise<void> {
    if (!this.isOpen) {
      throw new Error('LocalVaultStorage is closed.');
    }
    assertNoProhibitedFields(row);
    if (!row.envelope.ciphertextBase64 || !row.envelope.nonceBase64 || !row.envelope.authTagBase64) {
      throw new Error('VaultItem must contain an encrypted envelope.');
    }

    this.memoryItems.set(row.vaultItemId, row);

    if (this.connection) {
      await this.connection.execute(
        `INSERT OR REPLACE INTO LocalVaultItems
         (VaultItemId, ItemType, Category, DisplayName, EncryptedPayload, Nonce, AuthTag, Algorithm, KeyVersion, SchemaVersion, MaskedIdentifier, LastFour, ExpiryDate, UpdatedAtUtc, ArchivedAtUtc, DeletedAtUtc)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          row.vaultItemId,
          row.itemType,
          row.category,
          row.displayName ?? null,
          row.envelope.ciphertextBase64,
          row.envelope.nonceBase64,
          row.envelope.authTagBase64,
          row.envelope.algorithm,
          row.envelope.keyVersion,
          row.envelope.schemaVersion,
          row.maskedIdentifier ?? null,
          row.lastFour ?? null,
          row.expiryDate ?? null,
          row.updatedAtUtc,
          row.archivedAtUtc ?? null,
          row.deletedAtUtc ?? null,
        ],
      );
    }
  }

  async getVaultItem(vaultItemId: string): Promise<LocalVaultItemRow | null> {
    if (!this.isOpen) {
      throw new Error('LocalVaultStorage is closed.');
    }
    return this.memoryItems.get(vaultItemId) ?? null;
  }

  async close(): Promise<void> {
    if (this.connection && this.isOpen) {
      await this.connection.close();
    }
    this.isOpen = false;
    this.memoryItems.clear();
  }
}
