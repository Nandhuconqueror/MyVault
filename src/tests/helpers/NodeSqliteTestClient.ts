import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

import {
  DatabaseClient,
  SqlBindValue,
  SqlRunResult,
} from '@/src/infrastructure/database/connection/DatabaseClient';

function toSqliteInputs(params: SqlBindValue[]): SQLInputValue[] {
  return params.map((value) => value as SQLInputValue);
}

export class NodeSqliteTestClient implements DatabaseClient {
  private readonly db: DatabaseSync;

  constructor() {
    this.db = new DatabaseSync(':memory:');
    this.db.exec('PRAGMA foreign_keys = ON;');
  }

  async execAsync(sql: string): Promise<void> {
    this.db.exec(sql);
  }

  async runAsync(
    sql: string,
    params: SqlBindValue[] = []
  ): Promise<SqlRunResult> {
    const stmt = this.db.prepare(sql);
    const result = stmt.run(...toSqliteInputs(params));
    return {
      changes: Number(result.changes),
      lastInsertRowId: Number(result.lastInsertRowid),
    };
  }

  async getFirstAsync<T>(
    sql: string,
    params: SqlBindValue[] = []
  ): Promise<T | null> {
    const stmt = this.db.prepare(sql);
    const row = stmt.get(...toSqliteInputs(params));
    return (row as T | undefined) ?? null;
  }

  async getAllAsync<T>(
    sql: string,
    params: SqlBindValue[] = []
  ): Promise<T[]> {
    const stmt = this.db.prepare(sql);
    return stmt.all(...toSqliteInputs(params)) as T[];
  }

  async withTransactionAsync(task: () => Promise<void>): Promise<void> {
    this.db.exec('BEGIN IMMEDIATE;');
    try {
      await task();
      this.db.exec('COMMIT;');
    } catch (error) {
      this.db.exec('ROLLBACK;');
      throw error;
    }
  }

  close(): void {
    this.db.close();
  }
}
