import { nowIsoTimestamp } from '@/src/core/utils/date';
import { generateId } from '@/src/core/utils/uuid';
import { DatabaseClient } from '@/src/infrastructure/database/connection/DatabaseClient';

import {
  CreateDocumentInput,
  DocumentRecord,
  UpdateDocumentInput,
} from '../../domain/entities/Document';
import { DocumentRepository } from '../../domain/repositories/DocumentRepository';

export class SqliteDocumentRepository implements DocumentRepository {
  constructor(private readonly db: DatabaseClient) {}

  async getAll(): Promise<DocumentRecord[]> {
    return this.db.getAllAsync<DocumentRecord>(
      `SELECT id, documentType, title, issuer, maskedReference, issueDate,
              expiryDate, encryptedFilePath, mimeType, notes,
              createdAt, updatedAt
       FROM documents
       ORDER BY updatedAt DESC;`
    );
  }

  async getById(id: string): Promise<DocumentRecord | null> {
    return this.db.getFirstAsync<DocumentRecord>(
      `SELECT id, documentType, title, issuer, maskedReference, issueDate,
              expiryDate, encryptedFilePath, mimeType, notes,
              createdAt, updatedAt
       FROM documents
       WHERE id = ?;`,
      [id]
    );
  }

  async create(input: CreateDocumentInput): Promise<DocumentRecord> {
    const id = generateId();
    const now = nowIsoTimestamp();

    const record: DocumentRecord = {
      id,
      documentType: input.documentType,
      title: input.title,
      issuer: input.issuer ?? null,
      maskedReference: input.maskedReference ?? null,
      issueDate: input.issueDate ?? null,
      expiryDate: input.expiryDate ?? null,
      encryptedFilePath: input.encryptedFilePath ?? null,
      mimeType: input.mimeType ?? null,
      notes: input.notes ?? null,
      createdAt: now,
      updatedAt: now,
    };

    await this.db.runAsync(
      `INSERT INTO documents (
        id, documentType, title, issuer, maskedReference, issueDate,
        expiryDate, encryptedFilePath, mimeType, notes,
        createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        record.id,
        record.documentType,
        record.title,
        record.issuer,
        record.maskedReference,
        record.issueDate,
        record.expiryDate,
        record.encryptedFilePath,
        record.mimeType,
        record.notes,
        record.createdAt,
        record.updatedAt,
      ]
    );

    return record;
  }

  async update(
    id: string,
    input: UpdateDocumentInput
  ): Promise<DocumentRecord | null> {
    const existing = await this.getById(id);
    if (!existing) {
      return null;
    }

    const updated: DocumentRecord = {
      ...existing,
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
      updatedAt: nowIsoTimestamp(),
    };

    await this.db.runAsync(
      `UPDATE documents
       SET documentType = ?, title = ?, issuer = ?, maskedReference = ?,
           issueDate = ?, expiryDate = ?, encryptedFilePath = ?, mimeType = ?,
           notes = ?, updatedAt = ?
       WHERE id = ?;`,
      [
        updated.documentType,
        updated.title,
        updated.issuer,
        updated.maskedReference,
        updated.issueDate,
        updated.expiryDate,
        updated.encryptedFilePath,
        updated.mimeType,
        updated.notes,
        updated.updatedAt,
        id,
      ]
    );

    return updated;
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
}
