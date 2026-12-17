import { cardFormSchema } from '@/src/features/cards/application/validation/cardSchema';
import {
  formatCardExpiry,
  formatMaskedCardNumber,
} from '@/src/features/cards/domain/rules/cardFormatting';

describe('Cards validation and masking', () => {
  it('masks card numbers cleanly', () => {
    expect(formatMaskedCardNumber('1234')).toBe('•••• 1234');
    expect(formatMaskedCardNumber(null)).toBe('•••• ••••');
    expect(formatCardExpiry(5, 2028)).toBe('05/28');
    expect(formatCardExpiry(null, 2028)).toBeNull();
  });

  it('rejects invalid card inputs and accepts valid masked card inputs', () => {
    const invalid = cardFormSchema.safeParse({
      cardName: '',
      bankName: 'Test Bank',
      cardType: 'credit',
      network: 'Visa',
      lastFourDigits: '12',
      expiryMonth: '13',
      expiryYear: '',
      billingDay: '32',
      dueDay: '0',
      notes: '',
    });

    expect(invalid.success).toBe(false);

    const valid = cardFormSchema.safeParse({
      cardName: 'Everyday Card',
      bankName: 'Test Bank',
      cardType: 'debit',
      network: 'RuPay',
      lastFourDigits: '4321',
      expiryMonth: '9',
      expiryYear: '2029',
      billingDay: '1',
      dueDay: '15',
      notes: 'Salary account card',
    });

    expect(valid.success).toBe(true);
  });
});
