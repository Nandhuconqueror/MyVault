import { nowIsoTimestamp } from '@/src/core/utils/date';
import { generateId } from '@/src/core/utils/uuid';
import { DatabaseClient } from '@/src/infrastructure/database/connection/DatabaseClient';

import {
  CreatePaymentHistoryInput,
  CreatePaymentInput,
  Payment,
  PaymentHistoryEntry,
  UpdatePaymentInput,
} from '../../domain/entities/Payment';
import { PaymentRepository } from '../../domain/repositories/PaymentRepository';

export class SqlitePaymentRepository implements PaymentRepository {
  constructor(private readonly db: DatabaseClient) {}

  async getAll(): Promise<Payment[]> {
    return this.db.getAllAsync<Payment>(
      `SELECT id, title, category, payee, amountMinor, currency,
              dueDate, recurrence, status, notes, createdAt, updatedAt
       FROM payments
       ORDER BY dueDate ASC;`
    );
  }

  async getById(id: string): Promise<Payment | null> {
    return this.db.getFirstAsync<Payment>(
      `SELECT id, title, category, payee, amountMinor, currency,
              dueDate, recurrence, status, notes, createdAt, updatedAt
       FROM payments
       WHERE id = ?;`,
      [id]
    );
  }

  async create(input: CreatePaymentInput): Promise<Payment> {
    const id = generateId();
    const now = nowIsoTimestamp();

    const record: Payment = {
      id,
      title: input.title,
      category: input.category,
      payee: input.payee ?? null,
      amountMinor: input.amountMinor ?? null,
      currency: input.currency ?? 'INR',
      dueDate: input.dueDate,
      recurrence: input.recurrence ?? 'none',
      status: input.status ?? 'pending',
      notes: input.notes ?? null,
      createdAt: now,
      updatedAt: now,
    };

    await this.db.runAsync(
      `INSERT INTO payments (
        id, title, category, payee, amountMinor, currency,
        dueDate, recurrence, status, notes, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        record.id,
        record.title,
        record.category,
        record.payee,
        record.amountMinor,
        record.currency,
        record.dueDate,
        record.recurrence,
        record.status,
        record.notes,
        record.createdAt,
        record.updatedAt,
      ]
    );

    return record;
  }

  async update(id: string, input: UpdatePaymentInput): Promise<Payment | null> {
    const existing = await this.getById(id);
    if (!existing) {
      return null;
    }

    const updated: Payment = {
      ...existing,
      title: input.title ?? existing.title,
      category: input.category ?? existing.category,
      payee: input.payee !== undefined ? input.payee : existing.payee,
      amountMinor:
        input.amountMinor !== undefined
          ? input.amountMinor
          : existing.amountMinor,
      currency: input.currency ?? existing.currency,
      dueDate: input.dueDate ?? existing.dueDate,
      recurrence: input.recurrence ?? existing.recurrence,
      status: input.status ?? existing.status,
      notes: input.notes !== undefined ? input.notes : existing.notes,
      updatedAt: nowIsoTimestamp(),
    };

    await this.db.runAsync(
      `UPDATE payments
       SET title = ?, category = ?, payee = ?, amountMinor = ?, currency = ?,
           dueDate = ?, recurrence = ?, status = ?, notes = ?, updatedAt = ?
       WHERE id = ?;`,
      [
        updated.title,
        updated.category,
        updated.payee,
        updated.amountMinor,
        updated.currency,
        updated.dueDate,
        updated.recurrence,
        updated.status,
        updated.notes,
        updated.updatedAt,
        id,
      ]
    );

    return updated;
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.db.runAsync('DELETE FROM payments WHERE id = ?;', [
      id,
    ]);
    return result.changes > 0;
  }

  async deleteAll(): Promise<void> {
    await this.db.runAsync('DELETE FROM payments;');
  }

  async addHistoryEntry(
    input: CreatePaymentHistoryInput
  ): Promise<PaymentHistoryEntry> {
    const id = generateId();
    const now = nowIsoTimestamp();

    const entry: PaymentHistoryEntry = {
      id,
      paymentId: input.paymentId,
      amountMinor: input.amountMinor,
      paidDate: input.paidDate,
      notes: input.notes ?? null,
      createdAt: now,
    };

    await this.db.runAsync(
      `INSERT INTO payment_history (
        id, paymentId, amountMinor, paidDate, notes, createdAt
      ) VALUES (?, ?, ?, ?, ?, ?);`,
      [
        entry.id,
        entry.paymentId,
        entry.amountMinor,
        entry.paidDate,
        entry.notes,
        entry.createdAt,
      ]
    );

    return entry;
  }

  async getHistoryByPaymentId(
    paymentId: string
  ): Promise<PaymentHistoryEntry[]> {
    return this.db.getAllAsync<PaymentHistoryEntry>(
      `SELECT id, paymentId, amountMinor, paidDate, notes, createdAt
       FROM payment_history
       WHERE paymentId = ?
       ORDER BY paidDate DESC;`,
      [paymentId]
    );
  }
}
