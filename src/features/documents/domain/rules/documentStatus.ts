import { addDays, format } from 'date-fns';

import { DocumentType } from '../entities/Document';

export const DOCUMENT_CATEGORIES: { value: DocumentType; label: string }[] = [
  { value: 'aadhaar', label: 'Aadhaar' },
  { value: 'pan', label: 'PAN' },
  { value: 'driving_licence', label: 'Driving Licence' },
  { value: 'passport', label: 'Passport' },
  { value: 'voter_id', label: 'Voter ID' },
  { value: 'vehicle_rc', label: 'Vehicle RC' },
  { value: 'insurance', label: 'Insurance' },
  { value: 'puc', label: 'PUC' },
  { value: 'custom', label: 'Custom' },
];

export function getDocumentCategoryLabel(type: DocumentType): string {
  return (
    DOCUMENT_CATEGORIES.find((item) => item.value === type)?.label ?? 'Custom'
  );
}

export type DocumentExpiryStatus =
  | 'valid'
  | 'expiring_soon'
  | 'expired'
  | 'none';

export interface DocumentExpiryBadge {
  status: DocumentExpiryStatus;
  label: string;
}

export function getDocumentExpiryStatus(
  expiryDate: string | null,
  referenceDate: Date = new Date()
): DocumentExpiryBadge {
  if (!expiryDate) {
    return { status: 'none', label: 'No Expiry' };
  }

  const todayIso = format(referenceDate, 'yyyy-MM-dd');
  const soonIso = format(addDays(referenceDate, 30), 'yyyy-MM-dd');

  if (expiryDate < todayIso) {
    return { status: 'expired', label: 'Expired' };
  }
  if (expiryDate <= soonIso) {
    return { status: 'expiring_soon', label: 'Expiring Soon' };
  }
  return { status: 'valid', label: 'Valid' };
}
