import { nowIsoTimestamp } from '@/src/core/utils/date';
import { generateId } from '@/src/core/utils/uuid';
import { DatabaseClient } from '@/src/infrastructure/database/connection/DatabaseClient';
import {
  EncryptionError,
  EncryptionService,
} from '@/src/infrastructure/security/encryption/EncryptionService';

import {
  Card,
  CardType,
  CreateCardInput,
  UpdateCardInput,
} from '../../domain/entities/Card';
import { CardRepository } from '../../domain/repositories/CardRepository';

interface EncryptedCardRow {
  id: string;
  encryptedPayload: string;
  nonce: string;
  authTag: string;
  keyVersion: number;
  encryptionVersion: number;
  createdAt: string;
  updatedAt: string;
}

interface CardSecretPayload {
  cardName: string;
  bankName: string | null;
  cardType: CardType;
  network: string | null;
  lastFourDigits: string | null;
  expiryMonth: number | null;
  expiryYear: number | null;
  billingDay: number | null;
  dueDay: number | null;
  notes: string | null;
}

export class SqliteCardRepository implements CardRepository {
  constructor(
    private readonly db: DatabaseClient,
    private readonly encryption: EncryptionService
  ) {}

  async getAll(): Promise<Card[]> {
    const rows = await this.db.getAllAsync<EncryptedCardRow>(
      `SELECT id, encryptedPayload, nonce, authTag, keyVersion,
              encryptionVersion, createdAt, updatedAt
       FROM cards
       ORDER BY updatedAt DESC;`
    );

    const cards: Card[] = [];
    for (const row of rows) {
      cards.push(await this.decryptRow(row));
    }
    return cards;
  }

  async getById(id: string): Promise<Card | null> {
    const row = await this.db.getFirstAsync<EncryptedCardRow>(
      `SELECT id, encryptedPayload, nonce, authTag, keyVersion,
              encryptionVersion, createdAt, updatedAt
       FROM cards
       WHERE id = ?;`,
      [id]
    );
    return row ? this.decryptRow(row) : null;
  }

  async create(input: CreateCardInput): Promise<Card> {
    const id = generateId();
    const now = nowIsoTimestamp();

    const secretPayload: CardSecretPayload = {
      cardName: input.cardName,
      bankName: input.bankName ?? null,
      cardType: input.cardType,
      network: input.network ?? null,
      lastFourDigits: input.lastFourDigits ?? null,
      expiryMonth: input.expiryMonth ?? null,
      expiryYear: input.expiryYear ?? null,
      billingDay: input.billingDay ?? null,
      dueDay: input.dueDay ?? null,
      notes: input.notes ?? null,
    };

    const encrypted = await this.encryption.encryptString(
      JSON.stringify(secretPayload)
    );

    await this.db.runAsync(
      `INSERT INTO cards (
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

  async update(id: string, input: UpdateCardInput): Promise<Card | null> {
    const existing = await this.getById(id);
    if (!existing) {
      return null;
    }

    const updatedSecret: CardSecretPayload = {
      cardName: input.cardName ?? existing.cardName,
      bankName: input.bankName !== undefined ? input.bankName : existing.bankName,
      cardType: input.cardType ?? existing.cardType,
      network: input.network !== undefined ? input.network : existing.network,
      lastFourDigits:
        input.lastFourDigits !== undefined
          ? input.lastFourDigits
          : existing.lastFourDigits,
      expiryMonth:
        input.expiryMonth !== undefined
          ? input.expiryMonth
          : existing.expiryMonth,
      expiryYear:
        input.expiryYear !== undefined ? input.expiryYear : existing.expiryYear,
      billingDay:
        input.billingDay !== undefined ? input.billingDay : existing.billingDay,
      dueDay: input.dueDay !== undefined ? input.dueDay : existing.dueDay,
      notes: input.notes !== undefined ? input.notes : existing.notes,
    };

    const updatedAt = nowIsoTimestamp();
    const encrypted = await this.encryption.encryptString(
      JSON.stringify(updatedSecret)
    );

    await this.db.runAsync(
      `UPDATE cards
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
    const result = await this.db.runAsync('DELETE FROM cards WHERE id = ?;', [
      id,
    ]);
    return result.changes > 0;
  }

  async deleteAll(): Promise<void> {
    await this.db.runAsync('DELETE FROM cards;');
  }

  private async decryptRow(row: EncryptedCardRow): Promise<Card> {
    const plaintext = await this.encryption.decryptString({
      ciphertext: row.encryptedPayload,
      nonce: row.nonce,
      authTag: row.authTag,
      keyVersion: row.keyVersion,
      encryptionVersion: row.encryptionVersion,
    });

    let parsed: CardSecretPayload;
    try {
      parsed = JSON.parse(plaintext) as CardSecretPayload;
    } catch {
      throw new EncryptionError('Corrupt decrypted card payload');
    }

    return {
      id: row.id,
      cardName: parsed.cardName,
      bankName: parsed.bankName,
      cardType: parsed.cardType,
      network: parsed.network,
      lastFourDigits: parsed.lastFourDigits,
      expiryMonth: parsed.expiryMonth,
      expiryYear: parsed.expiryYear,
      billingDay: parsed.billingDay,
      dueDay: parsed.dueDay,
      notes: parsed.notes,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }
}
