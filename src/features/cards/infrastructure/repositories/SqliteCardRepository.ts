import { nowIsoTimestamp } from '@/src/core/utils/date';
import { generateId } from '@/src/core/utils/uuid';
import { DatabaseClient } from '@/src/infrastructure/database/connection/DatabaseClient';

import { Card, CreateCardInput, UpdateCardInput } from '../../domain/entities/Card';
import { CardRepository } from '../../domain/repositories/CardRepository';

export class SqliteCardRepository implements CardRepository {
  constructor(private readonly db: DatabaseClient) {}

  async getAll(): Promise<Card[]> {
    return this.db.getAllAsync<Card>(
      `SELECT id, cardName, bankName, cardType, network, lastFourDigits,
              expiryMonth, expiryYear, billingDay, dueDay, notes,
              createdAt, updatedAt
       FROM cards
       ORDER BY updatedAt DESC;`
    );
  }

  async getById(id: string): Promise<Card | null> {
    return this.db.getFirstAsync<Card>(
      `SELECT id, cardName, bankName, cardType, network, lastFourDigits,
              expiryMonth, expiryYear, billingDay, dueDay, notes,
              createdAt, updatedAt
       FROM cards
       WHERE id = ?;`,
      [id]
    );
  }

  async create(input: CreateCardInput): Promise<Card> {
    const id = generateId();
    const now = nowIsoTimestamp();

    const record: Card = {
      id,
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
      createdAt: now,
      updatedAt: now,
    };

    await this.db.runAsync(
      `INSERT INTO cards (
        id, cardName, bankName, cardType, network, lastFourDigits,
        expiryMonth, expiryYear, billingDay, dueDay, notes,
        createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        record.id,
        record.cardName,
        record.bankName,
        record.cardType,
        record.network,
        record.lastFourDigits,
        record.expiryMonth,
        record.expiryYear,
        record.billingDay,
        record.dueDay,
        record.notes,
        record.createdAt,
        record.updatedAt,
      ]
    );

    return record;
  }

  async update(id: string, input: UpdateCardInput): Promise<Card | null> {
    const existing = await this.getById(id);
    if (!existing) {
      return null;
    }

    const updated: Card = {
      ...existing,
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
      updatedAt: nowIsoTimestamp(),
    };

    await this.db.runAsync(
      `UPDATE cards
       SET cardName = ?, bankName = ?, cardType = ?, network = ?,
           lastFourDigits = ?, expiryMonth = ?, expiryYear = ?,
           billingDay = ?, dueDay = ?, notes = ?, updatedAt = ?
       WHERE id = ?;`,
      [
        updated.cardName,
        updated.bankName,
        updated.cardType,
        updated.network,
        updated.lastFourDigits,
        updated.expiryMonth,
        updated.expiryYear,
        updated.billingDay,
        updated.dueDay,
        updated.notes,
        updated.updatedAt,
        id,
      ]
    );

    return updated;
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
}
