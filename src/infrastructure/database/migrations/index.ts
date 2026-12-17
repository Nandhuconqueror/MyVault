import { logger } from '@/src/core/logging/logger';
import { nowIsoTimestamp } from '@/src/core/utils/date';

import { DatabaseClient } from '../connection/DatabaseClient';
import { migration001InitialSchema } from './001_initial_schema';
import { migration002EncryptedCards } from './002_encrypted_cards';
import { migration003EncryptedDocuments } from './003_encrypted_documents';
import { Migration } from './types';

export const DEFAULT_MIGRATIONS: Migration[] = [
  migration001InitialSchema,
  migration002EncryptedCards,
  migration003EncryptedDocuments,
];

interface AppliedMigrationRow {
  version: number;
}

export async function runMigrations(
  db: DatabaseClient,
  migrations: Migration[] = DEFAULT_MIGRATIONS
): Promise<number[]> {
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      appliedAt TEXT NOT NULL
    );
  `);

  const appliedRows = await db.getAllAsync<AppliedMigrationRow>(
    'SELECT version FROM schema_migrations ORDER BY version ASC;'
  );
  const appliedVersions = new Set(appliedRows.map((row) => row.version));

  const sorted = [...migrations].sort((a, b) => a.version - b.version);
  const newlyApplied: number[] = [];

  for (const migration of sorted) {
    if (appliedVersions.has(migration.version)) {
      continue;
    }

    await db.withTransactionAsync(async () => {
      await migration.up(db);
      await db.runAsync(
        'INSERT INTO schema_migrations (version, name, appliedAt) VALUES (?, ?, ?);',
        [migration.version, migration.name, nowIsoTimestamp()]
      );
    });

    newlyApplied.push(migration.version);
    logger.info(
      'Migrations',
      `Applied migration v${migration.version} (${migration.name})`
    );
  }

  return newlyApplied;
}
