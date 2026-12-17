export type DocumentType =
  | 'aadhaar'
  | 'pan'
  | 'driving_licence'
  | 'passport'
  | 'voter_id'
  | 'vehicle_rc'
  | 'insurance'
  | 'puc'
  | 'custom';

export interface DocumentRecord {
  id: string;
  documentType: DocumentType;
  title: string;
  issuer: string | null;
  maskedReference: string | null;
  issueDate: string | null;
  expiryDate: string | null;
  encryptedFilePath: string | null;
  mimeType: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDocumentInput {
  documentType: DocumentType;
  title: string;
  issuer?: string | null;
  maskedReference?: string | null;
  issueDate?: string | null;
  expiryDate?: string | null;
  encryptedFilePath?: string | null;
  mimeType?: string | null;
  notes?: string | null;
}

export type UpdateDocumentInput = Partial<CreateDocumentInput>;
