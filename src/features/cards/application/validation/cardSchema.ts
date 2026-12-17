import { z } from 'zod';

const optionalTrimmedText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be ${max} characters or fewer`)
    .optional()
    .or(z.literal(''));

const optionalIntInRange = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .refine((val) => val === '' || /^\d+$/.test(val), {
      message: `${label} must be a whole number`,
    })
    .refine(
      (val) => {
        if (val === '') return true;
        const num = Number(val);
        return num >= min && num <= max;
      },
      { message: `${label} must be between ${min} and ${max}` }
    );

export const cardFormSchema = z
  .object({
    cardName: z
      .string()
      .trim()
      .min(1, 'Card nickname is required')
      .max(60, 'Card nickname must be 60 characters or fewer'),
    bankName: optionalTrimmedText(60, 'Bank name'),
    cardType: z.enum(['credit', 'debit']),
    network: optionalTrimmedText(30, 'Network'),
    lastFourDigits: z
      .string()
      .trim()
      .refine((val) => val === '' || /^\d{4}$/.test(val), {
        message: 'Last four digits must be exactly 4 digits',
      }),
    expiryMonth: optionalIntInRange(1, 12, 'Expiry month'),
    expiryYear: optionalIntInRange(2000, 2099, 'Expiry year'),
    billingDay: optionalIntInRange(1, 31, 'Billing day'),
    dueDay: optionalIntInRange(1, 31, 'Due day'),
    notes: optionalTrimmedText(500, 'Notes'),
  })
  .refine(
    (data) =>
      (data.expiryMonth === '' && data.expiryYear === '') ||
      (data.expiryMonth !== '' && data.expiryYear !== ''),
    {
      message: 'Provide both expiry month and expiry year, or leave both blank',
      path: ['expiryMonth'],
    }
  );

export type CardFormValues = z.infer<typeof cardFormSchema>;
