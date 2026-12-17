import * as SQLite from 'expo-sqlite';

import { DatabaseClient, SqlBindValue, SqlRunResult } from './DatabaseClient';

const DATABASE_NAME = 'myvault.db';

export class ExpoSqliteClient implements DatabaseClient {
  private constructor(private readonly db: SQLite.SQLiteDatabase) {}

  static async open(databaseName = DATABASE_NAME): Promise<ExpoSqliteClient> {
    const db = await SQLite.openDatabaseAsync(databaseName);
    await db.execAsync('PRAGMA foreign_keys = ON;');
    await db.execAsync('PRAGMA journal_mode = WAL;');
    return new ExpoSqliteClient(db);
  }

  async execAsync(sql: string): Promise<void> {
    await this.db.execAsync(sql);
  }

  async runAsync(
    sql: string,
    params: SqlBindValue[] = []
  ): Promise<SqlRunResult> {
    const result = await this.db.runAsync(sql, params);
    return {
      changes: result.changes,
      lastInsertRowId: result.lastInsertRowId,
    };
  }

  async getFirstAsync<T>(
    sql: string,
    params: SqlBindValue[] = []
  ): Promise<T | null> {
    return this.db.getFirstAsync<T>(sql, params);
  }

  async getAllAsync<T>(
    sql: string,
    params: SqlBindValue[] = []
  ): Promise<T[]> {
    return this.db.getAllAsync<T>(sql, params);
  }

  async withTransactionAsync(task: () => Promise<void>): Promise<void> {
    await this.db.withTransactionAsync(task);
  }

  async closeAsync(): Promise<void> {
    await this.db.closeAsync();
  }
}
