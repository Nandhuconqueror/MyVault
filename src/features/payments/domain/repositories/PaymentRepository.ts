import {
  CreatePaymentHistoryInput,
  CreatePaymentInput,
  Payment,
  PaymentHistoryEntry,
  UpdatePaymentInput,
} from '../entities/Payment';

export interface PaymentRepository {
  getAll(): Promise<Payment[]>;
  getById(id: string): Promise<Payment | null>;
  create(input: CreatePaymentInput): Promise<Payment>;
  update(id: string, input: UpdatePaymentInput): Promise<Payment | null>;
  delete(id: string): Promise<boolean>;
  deleteAll(): Promise<void>;
  addHistoryEntry(input: CreatePaymentHistoryInput): Promise<PaymentHistoryEntry>;
  getHistoryByPaymentId(paymentId: string): Promise<PaymentHistoryEntry[]>;
}
