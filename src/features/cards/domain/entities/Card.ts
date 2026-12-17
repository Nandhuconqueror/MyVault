export type CardType = 'credit' | 'debit';

export interface Card {
  id: string;
  cardName: string;
  bankName: string | null;
  cardType: CardType;
  network: string | null;
  lastFourDigits: string | null;
  expiryMonth: number | null;
  expiryYear: number | null;
  billingDay: number | null;
  dueDay: number | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCardInput {
  cardName: string;
  bankName?: string | null;
  cardType: CardType;
  network?: string | null;
  lastFourDigits?: string | null;
  expiryMonth?: number | null;
  expiryYear?: number | null;
  billingDay?: number | null;
  dueDay?: number | null;
  notes?: string | null;
}

export type UpdateCardInput = Partial<CreateCardInput>;
