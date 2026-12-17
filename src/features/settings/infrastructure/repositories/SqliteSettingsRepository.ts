import { nowIsoTimestamp } from '@/src/core/utils/date';
import { DatabaseClient } from '@/src/infrastructure/database/connection/DatabaseClient';

import {
  AppSettingEntry,
  SettingsRepository,
} from '../../application/repositories/SettingsRepository';

export class SqliteSettingsRepository implements SettingsRepository {
  constructor(private readonly db: DatabaseClient) {}

  async get(key: string): Promise<string | null> {
    const row = await this.db.getFirstAsync<{ value: string }>(
      'SELECT value FROM app_settings WHERE key = ?;',
      [key]
    );
    return row ? row.value : null;
  }

  async set(key: string, value: string): Promise<void> {
    await this.db.runAsync(
      `INSERT INTO app_settings (key, value, updatedAt)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updatedAt = excluded.updatedAt;`,
      [key, value, nowIsoTimestamp()]
    );
  }

  async getAll(): Promise<AppSettingEntry[]> {
    return this.db.getAllAsync<AppSettingEntry>(
      'SELECT key, value, updatedAt FROM app_settings ORDER BY key ASC;'
    );
  }

  async delete(key: string): Promise<boolean> {
    const result = await this.db.runAsync(
      'DELETE FROM app_settings WHERE key = ?;',
      [key]
    );
    return result.changes > 0;
  }

  async clearAll(): Promise<void> {
    await this.db.runAsync('DELETE FROM app_settings;');
  }
}
