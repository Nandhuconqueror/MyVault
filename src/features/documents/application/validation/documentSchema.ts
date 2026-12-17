import { z } from 'zod';

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const optionalDateOnly = (label: string) =>
  z
    .string()
    .trim()
    .refine((val) => val === '' || DATE_ONLY_REGEX.test(val), {
      message: `${label} must be in YYYY-MM-DD format`,
    });

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be ${max} characters or fewer`)
    .optional()
    .or(z.literal(''));

export const documentFormSchema = z.object({
  documentType: z.enum([
    'aadhaar',
    'pan',
    'driving_licence',
    'passport',
    'voter_id',
    'vehicle_rc',
    'insurance',
    'puc',
    'custom',
  ]),
  title: z
    .string()
    .trim()
    .min(1, 'Document title is required')
    .max(80, 'Document title must be 80 characters or fewer'),
  issuer: optionalText(80, 'Issuer'),
  maskedReference: optionalText(40, 'Masked reference'),
  issueDate: optionalDateOnly('Issue date'),
  expiryDate: optionalDateOnly('Expiry date'),
  notes: optionalText(500, 'Notes'),
});

export type DocumentFormValues = z.infer<typeof documentFormSchema>;
