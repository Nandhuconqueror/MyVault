import { logger } from '@/src/core/logging/logger';
import { ExpoSqliteClient } from '@/src/infrastructure/database/connection/ExpoSqliteClient';
import { runMigrations } from '@/src/infrastructure/database/migrations';
import { seedDevelopmentData } from '@/src/infrastructure/database/seed/devSeed';

import { AppContainer, createAppContainer } from '../container/AppContainer';

export async function initializeApp(): Promise<AppContainer> {
  const db = await ExpoSqliteClient.open();
  await runMigrations(db);

  const container = createAppContainer(db);

  if (__DEV__) {
    await seedDevelopmentData({
      cards: container.cards,
      documents: container.documents,
      payments: container.payments,
      events: container.events,
    });
  }

  logger.info('Bootstrap', 'Application database initialized');
  return container;
}
