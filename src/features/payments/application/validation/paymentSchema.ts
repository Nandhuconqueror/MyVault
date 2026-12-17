import { z } from 'zod';

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const AMOUNT_REGEX = /^\d+(?:\.\d{1,2})?$/;

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be ${max} characters or fewer`)
    .optional()
    .or(z.literal(''));

export const paymentFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Payment title is required')
    .max(80, 'Payment title must be 80 characters or fewer'),
  category: z.string().trim().min(1, 'Category is required'),
  payee: optionalText(80, 'Payee'),
  amountRupees: z
    .string()
    .trim()
    .refine((val) => val === '' || AMOUNT_REGEX.test(val), {
      message: 'Enter a valid amount (up to 2 decimal places)',
    }),
  dueDate: z
    .string()
    .trim()
    .regex(DATE_ONLY_REGEX, 'Due date must be in YYYY-MM-DD format'),
  recurrence: z.enum(['none', 'weekly', 'monthly', 'quarterly', 'yearly']),
  notes: optionalText(500, 'Notes'),
});

export type PaymentFormValues = z.infer<typeof paymentFormSchema>;
