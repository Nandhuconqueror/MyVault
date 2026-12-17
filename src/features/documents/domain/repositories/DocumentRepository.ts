import {
  CreateDocumentInput,
  DocumentRecord,
  UpdateDocumentInput,
} from '../entities/Document';

export interface DocumentRepository {
  getAll(): Promise<DocumentRecord[]>;
  getById(id: string): Promise<DocumentRecord | null>;
  create(input: CreateDocumentInput): Promise<DocumentRecord>;
  update(id: string, input: UpdateDocumentInput): Promise<DocumentRecord | null>;
  delete(id: string): Promise<boolean>;
  deleteAll(): Promise<void>;
}
