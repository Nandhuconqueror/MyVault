import { randomBytes } from 'node:crypto';

import {
  deleteDocument,
  importDocument,
} from '@/src/features/documents/application/use-cases/documentUseCases';
import { SqliteDocumentRepository } from '@/src/features/documents/infrastructure/repositories/SqliteDocumentRepository';
import { runMigrations } from '@/src/infrastructure/database/migrations';
import {
  EncryptedFileStore,
  TemporaryPreviewHandle,
} from '@/src/infrastructure/files/EncryptedFileStore';
import {
  decodeVaultBlob,
  encodeVaultBlob,
} from '@/src/infrastructure/files/vaultBlobFormat';
import { AesGcmEncryptionService } from '@/src/infrastructure/security/encryption/AesGcmEncryptionService';
import { EncryptionError } from '@/src/infrastructure/security/encryption/EncryptionService';

import { InMemoryVaultKeyStore } from '../helpers/InMemoryVaultKeyStore';
import { NodeSqliteTestClient } from '../helpers/NodeSqliteTestClient';

class FakeEncryptedFileStore implements EncryptedFileStore {
  public readonly blobs = new Map<string, Uint8Array>();

  constructor(
    private readonly encryption: AesGcmEncryptionService,
    private readonly plaintextSources: Map<string, Uint8Array>
  ) {}

  async saveEncryptedFile(sourceUri: string): Promise<string> {
    const plaintext = this.plaintextSources.get(sourceUri);
    if (!plaintext) throw new Error('Source not found');

    const encrypted = await this.encryption.encryptBytes(plaintext);
    const blob = encodeVaultBlob({
      encryptionVersion: encrypted.encryptionVersion,
      keyVersion: encrypted.keyVersion,
      nonce: encrypted.nonce,
      authTag: encrypted.authTag,
      ciphertext: encrypted.ciphertext,
    });

    const opaqueId = `opaque-${this.blobs.size + 1}.vault`;
    this.blobs.set(opaqueId, blob);
    return opaqueId;
  }

  async readDecryptedBytes(opaqueFileId: string): Promise<Uint8Array> {
    const blob = this.blobs.get(opaqueFileId);
    if (!blob) throw new Error('Blob not found');
    const parts = decodeVaultBlob(blob);
    return this.encryption.decryptBytes(
      parts.ciphertext,
      parts.nonce,
      parts.authTag,
      parts.keyVersion,
      parts.encryptionVersion
    );
  }

  async createTemporaryPreviewFile(
    opaqueFileId: string
  ): Promise<TemporaryPreviewHandle> {
    await this.readDecryptedBytes(opaqueFileId);
    return { uri: `cache://${opaqueFileId}`, cleanup: () => {} };
  }

  async deleteEncryptedFile(opaqueFileId: string): Promise<void> {
    this.blobs.delete(opaqueFileId);
  }

  async clearAllFiles(): Promise<void> {
    this.blobs.clear();
  }
}

describe('Document Vault encryption security gate', () => {
  let db: NodeSqliteTestClient;
  let keyStore: InMemoryVaultKeyStore;
  let encryption: AesGcmEncryptionService;

  beforeEach(async () => {
    db = new NodeSqliteTestClient();
    await runMigrations(db);
    keyStore = new InMemoryVaultKeyStore();
    encryption = new AesGcmEncryptionService(
      keyStore,
      async (count) => new Uint8Array(randomBytes(count))
    );
  });

  afterEach(() => {
    db.close();
  });

  it('stores zero plaintext document metadata in SQLite', async () => {
    const repo = new SqliteDocumentRepository(db, encryption);
    await repo.create({
      documentType: 'passport',
      title: 'UniquePassportTitle',
      issuer: 'UniquePassportAuthority',
      maskedReference: 'XXXX-7788',
      issueDate: '2022-03-01',
      expiryDate: '2032-02-28',
      notes: 'UniqueDocumentSecretNote',
    });

    const rawRows = await db.getAllAsync<Record<string, unknown>>(
      'SELECT * FROM documents;'
    );
    expect(rawRows).toHaveLength(1);

    const serialized = JSON.stringify(rawRows[0]);
    expect(serialized).not.toContain('UniquePassportTitle');
    expect(serialized).not.toContain('UniquePassportAuthority');
    expect(serialized).not.toContain('XXXX-7788');
    expect(serialized).not.toContain('UniqueDocumentSecretNote');
  });

  it('encrypts imported file bytes with opaque filenames, detects tampering, and deletes files cleanly', async () => {
    const repo = new SqliteDocumentRepository(db, encryption);
    const samplePdfBytes = new TextEncoder().encode('%PDF-1.4-SECRET-AADHAAR');
    const sources = new Map([['picker://aadhaar.pdf', samplePdfBytes]]);
    const fileStore = new FakeEncryptedFileStore(encryption, sources);

    const doc = await importDocument(
      repo,
      fileStore,
      {
        documentType: 'aadhaar',
        title: 'Aadhaar Card',
        maskedReference: 'XXXX-1234',
      },
      {
        uri: 'picker://aadhaar.pdf',
        mimeType: 'application/pdf',
        fileName: 'aadhaar.pdf',
      }
    );

    expect(doc.encryptedFilePath).toMatch(/^opaque-\d+\.vault$/);
    const storedBlob = fileStore.blobs.get(doc.encryptedFilePath!)!;
    expect(new TextDecoder().decode(storedBlob)).not.toContain('SECRET-AADHAAR');

    const decrypted = await fileStore.readDecryptedBytes(doc.encryptedFilePath!);
    expect(new TextDecoder().decode(decrypted)).toBe('%PDF-1.4-SECRET-AADHAAR');

    // Tamper last byte of stored encrypted blob
    const tampered = new Uint8Array(storedBlob);
    tampered[tampered.length - 1] ^= 0xff;
    fileStore.blobs.set(doc.encryptedFilePath!, tampered);
    await expect(
      fileStore.readDecryptedBytes(doc.encryptedFilePath!)
    ).rejects.toThrow(EncryptionError);

    // Delete removes both DB record and encrypted blob
    const deleted = await deleteDocument(repo, fileStore, doc.id);
    expect(deleted).toBe(true);
    expect(await repo.getById(doc.id)).toBeNull();
    expect(fileStore.blobs.size).toBe(0);
  });
});
