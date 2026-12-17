import { markPaymentAsPaid } from '@/src/features/payments/application/use-cases/paymentUseCases';
import {
  formatPaiseToRupees,
  parseRupeesToPaise,
} from '@/src/features/payments/domain/rules/money';
import {
  calculateNextDueDate,
  filterPayments,
} from '@/src/features/payments/domain/rules/paymentRecurrence';
import { SqlitePaymentRepository } from '@/src/features/payments/infrastructure/repositories/SqlitePaymentRepository';
import { runMigrations } from '@/src/infrastructure/database/migrations';

import { NodeSqliteTestClient } from '../helpers/NodeSqliteTestClient';

describe('Payment Manager domain and use cases', () => {
  let db: NodeSqliteTestClient;

  beforeEach(async () => {
    db = new NodeSqliteTestClient();
    await runMigrations(db);
  });

  afterEach(() => {
    db.close();
  });

  it('parses and formats paise using integer arithmetic without float drift', () => {
    expect(parseRupeesToPaise('19.99')).toBe(1999);
    expect(parseRupeesToPaise('1000.5')).toBe(100050);
    expect(parseRupeesToPaise('0.05')).toBe(5);
    expect(parseRupeesToPaise('')).toBeNull();

    expect(formatPaiseToRupees(1999, 'INR')).toBe('₹19.99');
    expect(formatPaiseToRupees(100050, 'INR')).toBe('₹1000.50');
    expect(formatPaiseToRupees(null, 'INR')).toBe('Amount unset');
  });

  it('calculates recurring due dates around month-end, leap year, and year-end', () => {
    expect(calculateNextDueDate('2026-01-31', 'monthly')).toBe('2026-02-28');
    expect(calculateNextDueDate('2024-01-31', 'monthly')).toBe('2024-02-29');
    expect(calculateNextDueDate('2026-12-31', 'monthly')).toBe('2027-01-31');
    expect(calculateNextDueDate('2026-11-30', 'quarterly')).toBe('2027-02-28');
    expect(calculateNextDueDate('2024-02-29', 'yearly')).toBe('2025-02-28');
    expect(calculateNextDueDate('2026-12-28', 'weekly')).toBe('2027-01-04');
    expect(calculateNextDueDate('2026-12-28', 'none')).toBeNull();
  });

  it('marks payment paid, retains history, and advances recurring occurrence only', async () => {
    const repo = new SqlitePaymentRepository(db);
    const recurring = await repo.create({
      title: 'Broadband',
      category: 'broadband',
      amountMinor: 99900,
      dueDate: '2026-01-31',
      recurrence: 'monthly',
    });

    const result = await markPaymentAsPaid(repo, recurring.id);
    expect(result?.paidPayment.status).toBe('paid');
    expect(result?.historyEntry.amountMinor).toBe(99900);
    expect(result?.nextOccurrence?.dueDate).toBe('2026-02-28');
    expect(result?.nextOccurrence?.status).toBe('pending');

    const all = await repo.getAll();
    expect(all).toHaveLength(2);
    expect(filterPayments(all, 'paid', '2026-02-01')).toHaveLength(1);
    expect(filterPayments(all, 'upcoming', '2026-02-01')).toHaveLength(1);
    expect(filterPayments(all, 'overdue', '2026-03-05')).toHaveLength(1);
  });
});
