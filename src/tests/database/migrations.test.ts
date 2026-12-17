import { runMigrations } from '@/src/infrastructure/database/migrations';
import { Migration } from '@/src/infrastructure/database/migrations/types';

import { NodeSqliteTestClient } from '../helpers/NodeSqliteTestClient';

describe('SQLite migrations', () => {
  let db: NodeSqliteTestClient;

  beforeEach(() => {
    db = new NodeSqliteTestClient();
  });

  afterEach(() => {
    db.close();
  });

  it('initializes all tables on a fresh database and is idempotent', async () => {
    const firstRun = await runMigrations(db);
    expect(firstRun).toEqual([1, 2, 3]);

    const secondRun = await runMigrations(db);
    expect(secondRun).toEqual([]);

    const tables = await db.getAllAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name ASC;"
    );
    const tableNames = tables.map((t) => t.name);

    expect(tableNames).toEqual(
      expect.arrayContaining([
        'app_settings',
        'cards',
        'documents',
        'events',
        'payment_history',
        'payments',
        'reminders',
        'schema_migrations',
      ])
    );
  });

  it('rolls back a failing migration without recording it', async () => {
    await runMigrations(db);

    const failingMigration: Migration = {
      version: 4,
      name: '004_failing',
      async up(client) {
        await client.execAsync('CREATE TABLE temp_test (id TEXT PRIMARY KEY);');
        throw new Error('Simulated migration failure');
      },
    };

    await expect(
      runMigrations(db, [failingMigration])
    ).rejects.toThrow('Simulated migration failure');

    const applied = await db.getAllAsync<{ version: number }>(
      'SELECT version FROM schema_migrations ORDER BY version ASC;'
    );
    expect(applied.map((row) => row.version)).toEqual([1, 2, 3]);

    const tempTable = await db.getFirstAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'temp_test';"
    );
    expect(tempTable).toBeNull();
  });
});
