export type PaymentRecurrence =
  | 'none'
  | 'weekly'
  | 'monthly'
  | 'quarterly'
  | 'yearly';

export type PaymentStatus = 'pending' | 'paid' | 'skipped';

export interface Payment {
  id: string;
  title: string;
  category: string;
  payee: string | null;
  amountMinor: number | null;
  currency: string;
  dueDate: string;
  recurrence: PaymentRecurrence;
  status: PaymentStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentHistoryEntry {
  id: string;
  paymentId: string;
  amountMinor: number;
  paidDate: string;
  notes: string | null;
  createdAt: string;
}

export interface CreatePaymentInput {
  title: string;
  category: string;
  payee?: string | null;
  amountMinor?: number | null;
  currency?: string;
  dueDate: string;
  recurrence?: PaymentRecurrence;
  status?: PaymentStatus;
  notes?: string | null;
}

export type UpdatePaymentInput = Partial<CreatePaymentInput>;

export interface CreatePaymentHistoryInput {
  paymentId: string;
  amountMinor: number;
  paidDate: string;
  notes?: string | null;
}
