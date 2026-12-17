import { randomBytes } from 'node:crypto';

import { getCalendarOverview } from '@/src/features/calendar/application/use-cases/eventUseCases';
import { eventFormSchema } from '@/src/features/calendar/application/validation/eventSchema';
import { SqliteEventRepository } from '@/src/features/calendar/infrastructure/repositories/SqliteEventRepository';
import { getCards } from '@/src/features/cards/application/use-cases/cardUseCases';
import { SqliteCardRepository } from '@/src/features/cards/infrastructure/repositories/SqliteCardRepository';
import { getDashboardSummary } from '@/src/features/dashboard/application/use-cases/getDashboardSummary';
import { getDocuments } from '@/src/features/documents/application/use-cases/documentUseCases';
import { SqliteDocumentRepository } from '@/src/features/documents/infrastructure/repositories/SqliteDocumentRepository';
import { getPayments } from '@/src/features/payments/application/use-cases/paymentUseCases';
import { parseRupeesToPaise } from '@/src/features/payments/domain/rules/money';
import { SqlitePaymentRepository } from '@/src/features/payments/infrastructure/repositories/SqlitePaymentRepository';
import { planScheduledReminders } from '@/src/features/reminders/domain/rules/reminderPlanner';
import { runMigrations } from '@/src/infrastructure/database/migrations';
import { AesGcmEncryptionService } from '@/src/infrastructure/security/encryption/AesGcmEncryptionService';

import { InMemoryVaultKeyStore } from '../helpers/InMemoryVaultKeyStore';
import { NodeSqliteTestClient } from '../helpers/NodeSqliteTestClient';

describe('Quality & Edge-Case Review (Empty, Large, Invalid)', () => {
  let db: NodeSqliteTestClient;
  let cards: SqliteCardRepository;
  let documents: SqliteDocumentRepository;
  let payments: SqlitePaymentRepository;
  let events: SqliteEventRepository;

  beforeEach(async () => {
    db = new NodeSqliteTestClient();
    await runMigrations(db);
    const keyStore = new InMemoryVaultKeyStore();
    const encryption = new AesGcmEncryptionService(
      keyStore,
      async (count) => new Uint8Array(randomBytes(count))
    );
    cards = new SqliteCardRepository(db, encryption);
    documents = new SqliteDocumentRepository(db, encryption);
    payments = new SqlitePaymentRepository(db);
    events = new SqliteEventRepository(db);
  });

  afterEach(() => {
    db.close();
  });

  it('handles empty datasets gracefully across all modules', async () => {
    const summary = await getDashboardSummary(
      { cards, documents, payments, events },
      new Date('2027-01-01T00:00:00Z')
    );

    expect(summary.cardCount).toBe(0);
    expect(summary.documentCount).toBe(0);
    expect(summary.pendingPaymentCount).toBe(0);
    expect(summary.expiringDocumentCount).toBe(0);
    expect(summary.upcomingEventCount).toBe(0);

    expect(await getCards(cards, { query: 'anything' })).toEqual([]);
    expect(await getDocuments(documents, { category: 'aadhaar' })).toEqual([]);
    expect(await getPayments(payments, 'overdue')).toEqual([]);

    const cal = await getCalendarOverview(events, documents, 2027, 1);
    expect(cal.monthItems).toEqual([]);
    expect(cal.upcomingAgenda).toEqual([]);
  });

  it('handles large datasets cleanly without errors', async () => {
    for (let i = 0; i < 60; i++) {
      await cards.create({
        cardName: `Card ${i}`,
        cardType: i % 2 === 0 ? 'credit' : 'debit',
        lastFourDigits: String(1000 + i),
      });
      await documents.create({
        documentType: 'custom',
        title: `Doc ${i}`,
        expiryDate: '2027-02-01',
      });
      await payments.create({
        title: `Bill ${i}`,
        category: 'custom',
        amountMinor: 10000 + i,
        dueDate: `2027-02-${String((i % 28) + 1).padStart(2, '0')}`,
      });
      await events.create({
        title: `Event ${i}`,
        eventType: 'custom',
        eventDate: `2027-02-${String((i % 28) + 1).padStart(2, '0')}`,
      });
    }

    const summary = await getDashboardSummary(
      { cards, documents, payments, events },
      new Date('2027-01-20T00:00:00Z')
    );
    expect(summary.cardCount).toBe(60);
    expect(summary.documentCount).toBe(60);
    expect(summary.pendingPaymentCount).toBe(60);
    expect(summary.recentCards).toHaveLength(3);

    const planned = planScheduledReminders(
      { reminders: [], payments: [], documents: [], events: [] },
      new Date('2027-01-01T00:00:00Z')
    );
    expect(planned).toHaveLength(0);
  });

  it('rejects invalid monetary and event inputs', () => {
    expect(() => parseRupeesToPaise('12.345')).toThrow();
    expect(() => parseRupeesToPaise('-10')).toThrow();
    expect(() => parseRupeesToPaise('abc')).toThrow();

    expect(
      eventFormSchema.safeParse({
        title: '',
        eventType: 'birthday',
        eventDate: '14-08-1995',
        repeatsYearly: true,
      }).success
    ).toBe(false);
  });
});
