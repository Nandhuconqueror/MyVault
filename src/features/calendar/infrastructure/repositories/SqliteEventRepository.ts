import { nowIsoTimestamp } from '@/src/core/utils/date';
import { generateId } from '@/src/core/utils/uuid';
import { DatabaseClient } from '@/src/infrastructure/database/connection/DatabaseClient';

import {
  CalendarEvent,
  CreateEventInput,
  EventType,
  UpdateEventInput,
} from '../../domain/entities/CalendarEvent';
import { EventRepository } from '../../domain/repositories/EventRepository';

interface EventRow {
  id: string;
  title: string;
  eventType: EventType;
  eventDate: string;
  repeatsYearly: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

function mapRow(row: EventRow): CalendarEvent {
  return {
    ...row,
    repeatsYearly: row.repeatsYearly === 1,
  };
}

export class SqliteEventRepository implements EventRepository {
  constructor(private readonly db: DatabaseClient) {}

  async getAll(): Promise<CalendarEvent[]> {
    const rows = await this.db.getAllAsync<EventRow>(
      `SELECT id, title, eventType, eventDate, repeatsYearly, notes, createdAt, updatedAt
       FROM events
       ORDER BY eventDate ASC;`
    );
    return rows.map(mapRow);
  }

  async getById(id: string): Promise<CalendarEvent | null> {
    const row = await this.db.getFirstAsync<EventRow>(
      `SELECT id, title, eventType, eventDate, repeatsYearly, notes, createdAt, updatedAt
       FROM events
       WHERE id = ?;`,
      [id]
    );
    return row ? mapRow(row) : null;
  }

  async create(input: CreateEventInput): Promise<CalendarEvent> {
    const id = generateId();
    const now = nowIsoTimestamp();

    const record: CalendarEvent = {
      id,
      title: input.title,
      eventType: input.eventType,
      eventDate: input.eventDate,
      repeatsYearly: input.repeatsYearly ?? false,
      notes: input.notes ?? null,
      createdAt: now,
      updatedAt: now,
    };

    await this.db.runAsync(
      `INSERT INTO events (
        id, title, eventType, eventDate, repeatsYearly, notes, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        record.id,
        record.title,
        record.eventType,
        record.eventDate,
        record.repeatsYearly ? 1 : 0,
        record.notes,
        record.createdAt,
        record.updatedAt,
      ]
    );

    return record;
  }

  async update(
    id: string,
    input: UpdateEventInput
  ): Promise<CalendarEvent | null> {
    const existing = await this.getById(id);
    if (!existing) {
      return null;
    }

    const updated: CalendarEvent = {
      ...existing,
      title: input.title ?? existing.title,
      eventType: input.eventType ?? existing.eventType,
      eventDate: input.eventDate ?? existing.eventDate,
      repeatsYearly:
        input.repeatsYearly !== undefined
          ? input.repeatsYearly
          : existing.repeatsYearly,
      notes: input.notes !== undefined ? input.notes : existing.notes,
      updatedAt: nowIsoTimestamp(),
    };

    await this.db.runAsync(
      `UPDATE events
       SET title = ?, eventType = ?, eventDate = ?, repeatsYearly = ?, notes = ?, updatedAt = ?
       WHERE id = ?;`,
      [
        updated.title,
        updated.eventType,
        updated.eventDate,
        updated.repeatsYearly ? 1 : 0,
        updated.notes,
        updated.updatedAt,
        id,
      ]
    );

    return updated;
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.db.runAsync('DELETE FROM events WHERE id = ?;', [
      id,
    ]);
    return result.changes > 0;
  }

  async deleteAll(): Promise<void> {
    await this.db.runAsync('DELETE FROM events;');
  }
}
