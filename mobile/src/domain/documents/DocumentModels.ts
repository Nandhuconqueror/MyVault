export type DocumentCategory =
  | 'DrivingLicence'
  | 'PAN'
  | 'Aadhaar'
  | 'Passport'
  | 'VoterID'
  | 'Other';

export const ALLOWED_ATTACHMENT_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export type AllowedAttachmentMimeType = (typeof ALLOWED_ATTACHMENT_MIME_TYPES)[number];

export interface DocumentInput {
  category: DocumentCategory;
  displayName: string;
  issuingAuthority?: string;
  documentNumber?: string;
  issueDate?: string; // YYYY-MM-DD
  expiryDate?: string; // YYYY-MM-DD
  notes?: string;
}

export interface DocumentSecretPayload {
  issuingAuthority?: string;
  documentNumber?: string;
  issueDate?: string;
  expiryDate?: string;
  notes?: string;
}

export interface DocumentSummary {
  vaultItemId: string;
  category: DocumentCategory;
  displayName: string;
  maskedNumber: string | null;
  expiryDate?: string | null;
  attachmentCount: number;
  updatedAt: string;
}

export interface AttachmentMetadata {
  attachmentId: string;
  vaultItemId: string;
  contentType: AllowedAttachmentMimeType;
  encryptedSizeBytes: number;
  keyVersion: number;
  createdAt: string;
}

export function maskDocumentNumber(docNumber?: string): string | null {
  if (!docNumber) {
    return null;
  }
  const clean = docNumber.replace(/\s+/g, '');
  if (clean.length <= 4) {
    return '••••';
  }
  return `•••• ${clean.slice(-4)}`;
}

export function validateDocumentInput(input: DocumentInput): void {
  if (!input.displayName.trim()) {
    throw new Error('Document display name is required.');
  }
  if (input.issueDate && !/^\d{4}-\d{2}-\d{2}$/.test(input.issueDate)) {
    throw new Error('Issue date must be YYYY-MM-DD.');
  }
  if (input.expiryDate && !/^\d{4}-\d{2}-\d{2}$/.test(input.expiryDate)) {
    throw new Error('Expiry date must be YYYY-MM-DD.');
  }
}

export function validateAttachmentFile(contentType: string, sizeBytes: number): void {
  if (!ALLOWED_ATTACHMENT_MIME_TYPES.includes(contentType as AllowedAttachmentMimeType)) {
    throw new Error(`Unsupported attachment file type: ${contentType}`);
  }
  if (sizeBytes <= 0) {
    throw new Error('Attachment file is empty.');
  }
  if (sizeBytes > 25 * 1024 * 1024) {
    throw new Error('Attachment exceeds 25 MiB limit.');
  }
}
