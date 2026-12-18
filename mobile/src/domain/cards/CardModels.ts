export type CardType = 'Credit' | 'Debit';
export type CardNetwork = 'Visa' | 'Mastercard' | 'RuPay' | 'Amex' | 'Other';

export interface CardSecretPayload {
  cardholderName?: string;
  cardNumber?: string;
  notes?: string;
}

export interface CardInput {
  cardType: CardType;
  nickname: string;
  issuer: string;
  network: CardNetwork;
  lastFour: string;
  expiryMonth: number;
  expiryYear: number;
  cardholderName?: string;
  cardNumber?: string;
  notes?: string;
}

export interface CardSummary {
  vaultItemId: string;
  cardType: CardType;
  nickname: string;
  issuer: string;
  network: CardNetwork;
  maskedNumber: string;
  lastFour: string;
  expiryDisplay: string;
  archivedAt?: string | null;
  updatedAt: string;
}

export function formatMaskedLastFour(lastFour: string): string {
  const digits = lastFour.replace(/\D/g, '').slice(-4);
  return `•••• ${digits.padStart(4, '•')}`;
}

export function formatExpiry(month: number, year: number): string {
  const mm = String(month).padStart(2, '0');
  const yy = String(year).slice(-2);
  return `${mm}/${yy}`;
}

export function validateCardInput(input: CardInput): void {
  if (!input.nickname.trim()) {
    throw new Error('Card nickname is required.');
  }
  if (!input.issuer.trim()) {
    throw new Error('Issuer is required.');
  }

  const lastFourDigits = input.lastFour.replace(/\D/g, '');
  if (lastFourDigits.length !== 4) {
    throw new Error('Last four digits must be exactly 4 digits.');
  }

  if (input.cardNumber) {
    const cleanNum = input.cardNumber.replace(/[\s-]/g, '');
    if (!/^\d{12,19}$/.test(cleanNum)) {
      throw new Error('Card number must be 12 to 19 digits.');
    }
    if (cleanNum.slice(-4) !== lastFourDigits) {
      throw new Error('Last four digits must match the end of the card number.');
    }
  }

  if (input.expiryMonth < 1 || input.expiryMonth > 12) {
    throw new Error('Expiry month must be between 1 and 12.');
  }
  if (input.expiryYear < 2000 || input.expiryYear > 2100) {
    throw new Error('Expiry year is out of valid range.');
  }
}
