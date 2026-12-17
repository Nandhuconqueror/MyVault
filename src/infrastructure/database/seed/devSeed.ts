import { logger } from '@/src/core/logging/logger';
import { CardRepository } from '@/src/features/cards/domain/repositories/CardRepository';
import { EventRepository } from '@/src/features/calendar/domain/repositories/EventRepository';
import { DocumentRepository } from '@/src/features/documents/domain/repositories/DocumentRepository';
import { PaymentRepository } from '@/src/features/payments/domain/repositories/PaymentRepository';

export interface SeedRepositories {
  cards: CardRepository;
  documents: DocumentRepository;
  payments: PaymentRepository;
  events: EventRepository;
}

/**
 * Seeds synthetic, non-personal sample records in development mode only.
 * Never runs in production builds.
 */
export async function seedDevelopmentData(
  repos: SeedRepositories
): Promise<void> {
  if (!__DEV__) {
    return;
  }

  const [existingCards, existingDocs, existingPayments, existingEvents] =
    await Promise.all([
      repos.cards.getAll(),
      repos.documents.getAll(),
      repos.payments.getAll(),
      repos.events.getAll(),
    ]);

  if (
    existingCards.length > 0 ||
    existingDocs.length > 0 ||
    existingPayments.length > 0 ||
    existingEvents.length > 0
  ) {
    return;
  }

  await repos.cards.create({
    cardName: 'Sample Rewards Card',
    bankName: 'Sample Bank',
    cardType: 'credit',
    network: 'Visa',
    lastFourDigits: '0000',
    expiryMonth: 12,
    expiryYear: 2029,
    billingDay: 5,
    dueDay: 25,
    notes: 'Development sample record',
  });

  await repos.documents.create({
    documentType: 'custom',
    title: 'Sample Policy Document',
    issuer: 'Sample Issuer',
    maskedReference: 'XXXX-0000',
    issueDate: '2026-01-01',
    expiryDate: '2027-01-01',
    notes: 'Development sample record',
  });

  await repos.payments.create({
    title: 'Sample Internet Bill',
    category: 'broadband',
    payee: 'Sample ISP',
    amountMinor: 99900,
    currency: 'INR',
    dueDate: '2027-01-10',
    recurrence: 'monthly',
    status: 'pending',
    notes: 'Development sample record',
  });

  await repos.events.create({
    title: 'Sample Annual Renewal',
    eventType: 'renewal',
    eventDate: '2027-02-15',
    repeatsYearly: true,
    notes: 'Development sample record',
  });

  logger.info('Seed', 'Development sample data initialized');
}
