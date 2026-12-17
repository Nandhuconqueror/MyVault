import {
  EncryptedFileStore,
  TemporaryPreviewHandle,
} from '@/src/infrastructure/files/EncryptedFileStore';
import { bytesToBase64 } from '@/src/infrastructure/security/encryption/base64';

import {
  CreateDocumentInput,
  DocumentRecord,
  DocumentType,
  UpdateDocumentInput,
} from '../../domain/entities/Document';
import { DocumentRepository } from '../../domain/repositories/DocumentRepository';

export interface PickedDocumentFile {
  uri: string;
  mimeType: string;
  fileName: string;
}

export type DocumentPreviewResult =
  | { kind: 'image'; dataUri: string }
  | { kind: 'file'; handle: TemporaryPreviewHandle };

function inferExtension(mimeType: string | null): string {
  if (!mimeType) return 'pdf';
  if (mimeType === 'application/pdf') return 'pdf';
  if (mimeType === 'image/png') return 'png';
  if (mimeType === 'image/jpeg' || mimeType === 'image/jpg') return 'jpg';
  if (mimeType === 'image/webp') return 'webp';
  return 'bin';
}

export async function getDocuments(
  repo: DocumentRepository,
  options?: { query?: string; category?: DocumentType | 'all' }
): Promise<DocumentRecord[]> {
  const all = await repo.getAll();
  const normalizedQuery = options?.query?.trim().toLowerCase() ?? '';
  const category = options?.category ?? 'all';

  return all.filter((doc) => {
    if (category !== 'all' && doc.documentType !== category) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    const haystack = [
      doc.title,
      doc.issuer ?? '',
      doc.maskedReference ?? '',
      doc.documentType,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });
}

export async function getDocumentById(
  repo: DocumentRepository,
  id: string
): Promise<DocumentRecord | null> {
  return repo.getById(id);
}

export async function importDocument(
  repo: DocumentRepository,
  fileStore: EncryptedFileStore,
  input: CreateDocumentInput,
  pickedFile?: PickedDocumentFile | null
): Promise<DocumentRecord> {
  let opaqueFilePath: string | null = input.encryptedFilePath ?? null;
  let mimeType: string | null = input.mimeType ?? null;

  if (pickedFile) {
    opaqueFilePath = await fileStore.saveEncryptedFile(pickedFile.uri);
    mimeType = pickedFile.mimeType;
  }

  try {
    return await repo.create({
      ...input,
      encryptedFilePath: opaqueFilePath,
      mimeType,
    });
  } catch (error) {
    if (opaqueFilePath && pickedFile) {
      await fileStore.deleteEncryptedFile(opaqueFilePath).catch(() => {});
    }
    throw error;
  }
}

export async function updateDocument(
  repo: DocumentRepository,
  fileStore: EncryptedFileStore,
  id: string,
  input: UpdateDocumentInput,
  pickedFile?: PickedDocumentFile | null
): Promise<DocumentRecord | null> {
  const existing = await repo.getById(id);
  if (!existing) {
    return null;
  }

  let nextFilePath = existing.encryptedFilePath;
  let nextMimeType = existing.mimeType;

  if (pickedFile) {
    nextFilePath = await fileStore.saveEncryptedFile(pickedFile.uri);
    nextMimeType = pickedFile.mimeType;
  }

  try {
    const updated = await repo.update(id, {
      ...input,
      encryptedFilePath: nextFilePath,
      mimeType: nextMimeType,
    });

    if (
      pickedFile &&
      existing.encryptedFilePath &&
      existing.encryptedFilePath !== nextFilePath
    ) {
      await fileStore
        .deleteEncryptedFile(existing.encryptedFilePath)
        .catch(() => {});
    }

    return updated;
  } catch (error) {
    if (pickedFile && nextFilePath && nextFilePath !== existing.encryptedFilePath) {
      await fileStore.deleteEncryptedFile(nextFilePath).catch(() => {});
    }
    throw error;
  }
}

export async function deleteDocument(
  repo: DocumentRepository,
  fileStore: EncryptedFileStore,
  id: string
): Promise<boolean> {
  const existing = await repo.getById(id);
  if (!existing) {
    return false;
  }

  const deleted = await repo.delete(id);
  if (deleted && existing.encryptedFilePath) {
    await fileStore.deleteEncryptedFile(existing.encryptedFilePath);
  }
  return deleted;
}

export async function getDocumentForPreview(
  fileStore: EncryptedFileStore,
  document: DocumentRecord
): Promise<DocumentPreviewResult | null> {
  if (!document.encryptedFilePath) {
    return null;
  }

  if (document.mimeType?.startsWith('image/')) {
    const bytes = await fileStore.readDecryptedBytes(document.encryptedFilePath);
    const base64 = bytesToBase64(bytes);
    return {
      kind: 'image',
      dataUri: `data:${document.mimeType};base64,${base64}`,
    };
  }

  const handle = await fileStore.createTemporaryPreviewFile(
    document.encryptedFilePath,
    inferExtension(document.mimeType)
  );
  return {
    kind: 'file',
    handle,
  };
}
