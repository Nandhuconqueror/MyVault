import { z } from 'zod';

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const eventFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Event title is required')
    .max(80, 'Event title must be 80 characters or fewer'),
  eventType: z.enum([
    'birthday',
    'anniversary',
    'appointment',
    'renewal',
    'custom',
  ]),
  eventDate: z
    .string()
    .trim()
    .regex(DATE_ONLY_REGEX, 'Event date must be in YYYY-MM-DD format'),
  repeatsYearly: z.boolean(),
  notes: z
    .string()
    .trim()
    .max(500, 'Notes must be 500 characters or fewer')
    .optional()
    .or(z.literal('')),
});

export type EventFormValues = z.infer<typeof eventFormSchema>;
