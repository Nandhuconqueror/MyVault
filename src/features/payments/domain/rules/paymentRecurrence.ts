import { Payment, PaymentRecurrence } from '../entities/Payment';

export const PAYMENT_CATEGORIES: { value: string; label: string }[] = [
  { value: 'credit_card', label: 'Credit Card' },
  { value: 'emi', label: 'EMI' },
  { value: 'electricity', label: 'Electricity' },
  { value: 'mobile', label: 'Mobile' },
  { value: 'broadband', label: 'Broadband' },
  { value: 'rent', label: 'Rent' },
  { value: 'insurance', label: 'Insurance' },
  { value: 'subscription', label: 'Subscription' },
  { value: 'custom', label: 'Custom' },
];

export function getPaymentCategoryLabel(category: string): string {
  return (
    PAYMENT_CATEGORIES.find((c) => c.value === category)?.label ?? category
  );
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  switch (month) {
    case 2:
      return isLeapYear(year) ? 29 : 28;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    default:
      return 31;
  }
}

function parseDateOnly(dateStr: string): {
  year: number;
  month: number;
  day: number;
} {
  const [y, m, d] = dateStr.split('-').map(Number);
  return { year: y, month: m, day: d };
}

function formatDateOnly(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function addMonthsClamped(dateStr: string, monthsToAdd: number): string {
  const { year, month, day } = parseDateOnly(dateStr);
  const totalMonths = year * 12 + (month - 1) + monthsToAdd;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = (totalMonths % 12) + 1;
  const clampedDay = Math.min(day, daysInMonth(targetYear, targetMonth));
  return formatDateOnly(targetYear, targetMonth, clampedDay);
}

function addDaysDateOnly(dateStr: string, daysToAdd: number): string {
  const { year, month, day } = parseDateOnly(dateStr);
  const utc = new Date(Date.UTC(year, month - 1, day + daysToAdd));
  return formatDateOnly(
    utc.getUTCFullYear(),
    utc.getUTCMonth() + 1,
    utc.getUTCDate()
  );
}

/**
 * Computes the next due date for a recurring payment using date-only arithmetic.
 * Months that do not contain the requested day clamp to the last day of that month.
 */
export function calculateNextDueDate(
  currentDueDate: string,
  recurrence: PaymentRecurrence
): string | null {
  switch (recurrence) {
    case 'none':
      return null;
    case 'weekly':
      return addDaysDateOnly(currentDueDate, 7);
    case 'monthly':
      return addMonthsClamped(currentDueDate, 1);
    case 'quarterly':
      return addMonthsClamped(currentDueDate, 3);
    case 'yearly':
      return addMonthsClamped(currentDueDate, 12);
  }
}

export type PaymentFilter = 'upcoming' | 'overdue' | 'paid' | 'all';

export function filterPayments(
  payments: Payment[],
  filter: PaymentFilter,
  todayIso: string
): Payment[] {
  switch (filter) {
    case 'upcoming':
      return payments.filter(
        (p) => p.status === 'pending' && p.dueDate >= todayIso
      );
    case 'overdue':
      return payments.filter(
        (p) => p.status === 'pending' && p.dueDate < todayIso
      );
    case 'paid':
      return payments.filter((p) => p.status === 'paid');
    case 'all':
      return payments;
  }
}
