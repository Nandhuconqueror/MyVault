import { nowIsoTimestamp } from '@/src/core/utils/date';
import { generateId } from '@/src/core/utils/uuid';
import { DatabaseClient } from '@/src/infrastructure/database/connection/DatabaseClient';

import {
  CreateReminderInput,
  Reminder,
  ReminderReferenceType,
  UpdateReminderInput,
} from '../../domain/entities/Reminder';
import { ReminderRepository } from '../../domain/repositories/ReminderRepository';

interface ReminderRow {
  id: string;
  referenceType: ReminderReferenceType;
  referenceId: string;
  offsetDays: number;
  hour: number;
  minute: number;
  enabled: number;
  notificationId: string | null;
  createdAt: string;
}

function mapRow(row: ReminderRow): Reminder {
  return {
    ...row,
    enabled: row.enabled === 1,
  };
}

export class SqliteReminderRepository implements ReminderRepository {
  constructor(private readonly db: DatabaseClient) {}

  async getAll(): Promise<Reminder[]> {
    const rows = await this.db.getAllAsync<ReminderRow>(
      `SELECT id, referenceType, referenceId, offsetDays, hour, minute,
              enabled, notificationId, createdAt
       FROM reminders
       ORDER BY createdAt ASC;`
    );
    return rows.map(mapRow);
  }

  async getById(id: string): Promise<Reminder | null> {
    const row = await this.db.getFirstAsync<ReminderRow>(
      `SELECT id, referenceType, referenceId, offsetDays, hour, minute,
              enabled, notificationId, createdAt
       FROM reminders
       WHERE id = ?;`,
      [id]
    );
    return row ? mapRow(row) : null;
  }

  async getByReference(
    referenceType: ReminderReferenceType,
    referenceId: string
  ): Promise<Reminder[]> {
    const rows = await this.db.getAllAsync<ReminderRow>(
      `SELECT id, referenceType, referenceId, offsetDays, hour, minute,
              enabled, notificationId, createdAt
       FROM reminders
       WHERE referenceType = ? AND referenceId = ?
       ORDER BY offsetDays DESC;`,
      [referenceType, referenceId]
    );
    return rows.map(mapRow);
  }

  async create(input: CreateReminderInput): Promise<Reminder> {
    const id = generateId();
    const now = nowIsoTimestamp();

    const record: Reminder = {
      id,
      referenceType: input.referenceType,
      referenceId: input.referenceId,
      offsetDays: input.offsetDays,
      hour: input.hour,
      minute: input.minute,
      enabled: input.enabled ?? true,
      notificationId: input.notificationId ?? null,
      createdAt: now,
    };

    await this.db.runAsync(
      `INSERT INTO reminders (
        id, referenceType, referenceId, offsetDays, hour, minute,
        enabled, notificationId, createdAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        record.id,
        record.referenceType,
        record.referenceId,
        record.offsetDays,
        record.hour,
        record.minute,
        record.enabled ? 1 : 0,
        record.notificationId,
        record.createdAt,
      ]
    );

    return record;
  }

  async update(
    id: string,
    input: UpdateReminderInput
  ): Promise<Reminder | null> {
    const existing = await this.getById(id);
    if (!existing) {
      return null;
    }

    const updated: Reminder = {
      ...existing,
      offsetDays: input.offsetDays ?? existing.offsetDays,
      hour: input.hour ?? existing.hour,
      minute: input.minute ?? existing.minute,
      enabled: input.enabled !== undefined ? input.enabled : existing.enabled,
      notificationId:
        input.notificationId !== undefined
          ? input.notificationId
          : existing.notificationId,
    };

    await this.db.runAsync(
      `UPDATE reminders
       SET offsetDays = ?, hour = ?, minute = ?, enabled = ?, notificationId = ?
       WHERE id = ?;`,
      [
        updated.offsetDays,
        updated.hour,
        updated.minute,
        updated.enabled ? 1 : 0,
        updated.notificationId,
        id,
      ]
    );

    return updated;
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.db.runAsync(
      'DELETE FROM reminders WHERE id = ?;',
      [id]
    );
    return result.changes > 0;
  }

  async deleteByReference(
    referenceType: ReminderReferenceType,
    referenceId: string
  ): Promise<void> {
    await this.db.runAsync(
      'DELETE FROM reminders WHERE referenceType = ? AND referenceId = ?;',
      [referenceType, referenceId]
    );
  }

  async deleteAll(): Promise<void> {
    await this.db.runAsync('DELETE FROM reminders;');
  }
}
