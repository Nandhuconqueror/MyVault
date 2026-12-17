import { addDays, format, parseISO } from 'date-fns';

import { CalendarEvent } from '@/src/features/calendar/domain/entities/CalendarEvent';
import { EventRepository } from '@/src/features/calendar/domain/repositories/EventRepository';
import { Card } from '@/src/features/cards/domain/entities/Card';
import { CardRepository } from '@/src/features/cards/domain/repositories/CardRepository';
import { DocumentRecord } from '@/src/features/documents/domain/entities/Document';
import { DocumentRepository } from '@/src/features/documents/domain/repositories/DocumentRepository';
import { Payment } from '@/src/features/payments/domain/entities/Payment';
import { PaymentRepository } from '@/src/features/payments/domain/repositories/PaymentRepository';

export interface DashboardSummary {
  cardCount: number;
  documentCount: number;
  pendingPaymentCount: number;
  expiringDocumentCount: number;
  upcomingEventCount: number;
  recentCards: Card[];
  upcomingPayments: Payment[];
  expiringDocuments: DocumentRecord[];
  upcomingEvents: CalendarEvent[];
}

export async function getDashboardSummary(
  repos: {
    cards: CardRepository;
    documents: DocumentRepository;
    payments: PaymentRepository;
    events: EventRepository;
  },
  referenceDate: Date = new Date()
): Promise<DashboardSummary> {
  const [cards, documents, payments, events] = await Promise.all([
    repos.cards.getAll(),
    repos.documents.getAll(),
    repos.payments.getAll(),
    repos.events.getAll(),
  ]);

  const thresholdIso = format(addDays(referenceDate, 30), 'yyyy-MM-dd');
  const todayIso = format(referenceDate, 'yyyy-MM-dd');

  const upcomingPayments = payments
    .filter((p) => p.status === 'pending')
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const expiringDocuments = documents
    .filter((doc) => {
      if (!doc.expiryDate) return false;
      try {
        parseISO(doc.expiryDate);
        return doc.expiryDate <= thresholdIso;
      } catch {
        return false;
      }
    })
    .sort((a, b) => (a.expiryDate ?? '').localeCompare(b.expiryDate ?? ''));

  const upcomingEvents = events
    .filter((ev) => ev.eventDate >= todayIso)
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate));

  return {
    cardCount: cards.length,
    documentCount: documents.length,
    pendingPaymentCount: upcomingPayments.length,
    expiringDocumentCount: expiringDocuments.length,
    upcomingEventCount: upcomingEvents.length,
    recentCards: cards.slice(0, 3),
    upcomingPayments: upcomingPayments.slice(0, 3),
    expiringDocuments: expiringDocuments.slice(0, 3),
    upcomingEvents: upcomingEvents.slice(0, 3),
  };
}
