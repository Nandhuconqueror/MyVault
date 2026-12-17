import { format } from 'date-fns';

import { nowIsoTimestamp } from '@/src/core/utils/date';

import {
  CreatePaymentInput,
  Payment,
  PaymentHistoryEntry,
  UpdatePaymentInput,
} from '../../domain/entities/Payment';
import { PaymentRepository } from '../../domain/repositories/PaymentRepository';
import {
  calculateNextDueDate,
  filterPayments,
  PaymentFilter,
} from '../../domain/rules/paymentRecurrence';

export async function getPayments(
  repo: PaymentRepository,
  filter: PaymentFilter = 'all',
  referenceDate: Date = new Date()
): Promise<Payment[]> {
  const all = await repo.getAll();
  const todayIso = format(referenceDate, 'yyyy-MM-dd');
  return filterPayments(all, filter, todayIso);
}

export async function getPaymentById(
  repo: PaymentRepository,
  id: string
): Promise<Payment | null> {
  return repo.getById(id);
}

export async function getPaymentHistory(
  repo: PaymentRepository,
  paymentId: string
): Promise<PaymentHistoryEntry[]> {
  return repo.getHistoryByPaymentId(paymentId);
}

export async function createPayment(
  repo: PaymentRepository,
  input: CreatePaymentInput
): Promise<Payment> {
  return repo.create(input);
}

export async function updatePayment(
  repo: PaymentRepository,
  id: string,
  input: UpdatePaymentInput
): Promise<Payment | null> {
  return repo.update(id, input);
}

export interface MarkPaymentPaidResult {
  paidPayment: Payment;
  historyEntry: PaymentHistoryEntry;
  nextOccurrence: Payment | null;
}

export async function markPaymentAsPaid(
  repo: PaymentRepository,
  paymentId: string,
  options?: { paidAmountMinor?: number; notes?: string | null }
): Promise<MarkPaymentPaidResult | null> {
  const existing = await repo.getById(paymentId);
  if (!existing) {
    return null;
  }

  const paidAmountMinor = options?.paidAmountMinor ?? existing.amountMinor ?? 0;

  const paidPayment = await repo.update(paymentId, { status: 'paid' });
  if (!paidPayment) {
    return null;
  }

  const historyEntry = await repo.addHistoryEntry({
    paymentId,
    amountMinor: paidAmountMinor,
    paidDate: nowIsoTimestamp(),
    notes: options?.notes ?? null,
  });

  let nextOccurrence: Payment | null = null;
  const nextDueDate = calculateNextDueDate(
    existing.dueDate,
    existing.recurrence
  );

  if (nextDueDate) {
    nextOccurrence = await repo.create({
      title: existing.title,
      category: existing.category,
      payee: existing.payee,
      amountMinor: existing.amountMinor,
      currency: existing.currency,
      dueDate: nextDueDate,
      recurrence: existing.recurrence,
      status: 'pending',
      notes: existing.notes,
    });
  }

  return {
    paidPayment,
    historyEntry,
    nextOccurrence,
  };
}

export async function skipPayment(
  repo: PaymentRepository,
  paymentId: string
): Promise<Payment | null> {
  return repo.update(paymentId, { status: 'skipped' });
}

export async function deletePayment(
  repo: PaymentRepository,
  paymentId: string
): Promise<boolean> {
  return repo.delete(paymentId);
}
