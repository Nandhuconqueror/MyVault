import { nowIsoTimestamp } from '@/src/core/utils/date';
import { generateId } from '@/src/core/utils/uuid';
import { DatabaseClient } from '@/src/infrastructure/database/connection/DatabaseClient';
import {
  EncryptionError,
  EncryptionService,
} from '@/src/infrastructure/security/encryption/EncryptionService';

import {
  CreateDocumentInput,
  DocumentRecord,
  DocumentType,
  UpdateDocumentInput,
} from '../../domain/entities/Document';
import { DocumentRepository } from '../../domain/repositories/DocumentRepository';

interface EncryptedDocumentRow {
  id: string;
  encryptedPayload: string;
  nonce: string;
  authTag: string;
  keyVersion: number;
  encryptionVersion: number;
  createdAt: string;
  updatedAt: string;
}

interface DocumentSecretPayload {
  documentType: DocumentType;
  title: string;
  issuer: string | null;
  maskedReference: string | null;
  issueDate: string | null;
  expiryDate: string | null;
  encryptedFilePath: string | null;
  mimeType: string | null;
  notes: string | null;
}

export class SqliteDocumentRepository implements DocumentRepository {
  constructor(
    private readonly db: DatabaseClient,
    private readonly encryption: EncryptionService
  ) {}

  async getAll(): Promise<DocumentRecord[]> {
    const rows = await this.db.getAllAsync<EncryptedDocumentRow>(
      `SELECT id, encryptedPayload, nonce, authTag, keyVersion,
              encryptionVersion, createdAt, updatedAt
       FROM documents
       ORDER BY updatedAt DESC;`
    );

    const documents: DocumentRecord[] = [];
    for (const row of rows) {
      documents.push(await this.decryptRow(row));
    }
    return documents;
  }

  async getById(id: string): Promise<DocumentRecord | null> {
    const row = await this.db.getFirstAsync<EncryptedDocumentRow>(
      `SELECT id, encryptedPayload, nonce, authTag, keyVersion,
              encryptionVersion, createdAt, updatedAt
       FROM documents
       WHERE id = ?;`,
      [id]
    );
    return row ? this.decryptRow(row) : null;
  }

  async create(input: CreateDocumentInput): Promise<DocumentRecord> {
    const id = generateId();
    const now = nowIsoTimestamp();

    const secretPayload: DocumentSecretPayload = {
      documentType: input.documentType,
      title: input.title,
      issuer: input.issuer ?? null,
      maskedReference: input.maskedReference ?? null,
      issueDate: input.issueDate ?? null,
      expiryDate: input.expiryDate ?? null,
      encryptedFilePath: input.encryptedFilePath ?? null,
      mimeType: input.mimeType ?? null,
      notes: input.notes ?? null,
    };

    const encrypted = await this.encryption.encryptString(
      JSON.stringify(secretPayload)
    );

    await this.db.runAsync(
      `INSERT INTO documents (
        id, encryptedPayload, nonce, authTag, keyVersion,
        encryptionVersion, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        id,
        encrypted.ciphertext,
        encrypted.nonce,
        encrypted.authTag,
        encrypted.keyVersion,
        encrypted.encryptionVersion,
        now,
        now,
      ]
    );

    return {
      id,
      ...secretPayload,
      createdAt: now,
      updatedAt: now,
    };
  }

  async update(
    id: string,
    input: UpdateDocumentInput
  ): Promise<DocumentRecord | null> {
    const existing = await this.getById(id);
    if (!existing) {
      return null;
    }

    const updatedSecret: DocumentSecretPayload = {
      documentType: input.documentType ?? existing.documentType,
      title: input.title ?? existing.title,
      issuer: input.issuer !== undefined ? input.issuer : existing.issuer,
      maskedReference:
        input.maskedReference !== undefined
          ? input.maskedReference
          : existing.maskedReference,
      issueDate:
        input.issueDate !== undefined ? input.issueDate : existing.issueDate,
      expiryDate:
        input.expiryDate !== undefined ? input.expiryDate : existing.expiryDate,
      encryptedFilePath:
        input.encryptedFilePath !== undefined
          ? input.encryptedFilePath
          : existing.encryptedFilePath,
      mimeType: input.mimeType !== undefined ? input.mimeType : existing.mimeType,
      notes: input.notes !== undefined ? input.notes : existing.notes,
    };

    const updatedAt = nowIsoTimestamp();
    const encrypted = await this.encryption.encryptString(
      JSON.stringify(updatedSecret)
    );

    await this.db.runAsync(
      `UPDATE documents
       SET encryptedPayload = ?, nonce = ?, authTag = ?, keyVersion = ?,
           encryptionVersion = ?, updatedAt = ?
       WHERE id = ?;`,
      [
        encrypted.ciphertext,
        encrypted.nonce,
        encrypted.authTag,
        encrypted.keyVersion,
        encrypted.encryptionVersion,
        updatedAt,
        id,
      ]
    );

    return {
      id,
      ...updatedSecret,
      createdAt: existing.createdAt,
      updatedAt,
    };
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.db.runAsync(
      'DELETE FROM documents WHERE id = ?;',
      [id]
    );
    return result.changes > 0;
  }

  async deleteAll(): Promise<void> {
    await this.db.runAsync('DELETE FROM documents;');
  }

  private async decryptRow(row: EncryptedDocumentRow): Promise<DocumentRecord> {
    const plaintext = await this.encryption.decryptString({
      ciphertext: row.encryptedPayload,
      nonce: row.nonce,
      authTag: row.authTag,
      keyVersion: row.keyVersion,
      encryptionVersion: row.encryptionVersion,
    });

    let parsed: DocumentSecretPayload;
    try {
      parsed = JSON.parse(plaintext) as DocumentSecretPayload;
    } catch {
      throw new EncryptionError('Corrupt decrypted document payload');
    }

    return {
      id: row.id,
      documentType: parsed.documentType,
      title: parsed.title,
      issuer: parsed.issuer,
      maskedReference: parsed.maskedReference,
      issueDate: parsed.issueDate,
      expiryDate: parsed.expiryDate,
      encryptedFilePath: parsed.encryptedFilePath,
      mimeType: parsed.mimeType,
      notes: parsed.notes,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
