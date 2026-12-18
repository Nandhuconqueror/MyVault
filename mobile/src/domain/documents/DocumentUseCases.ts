import { FieldCryptoService } from '../crypto/FieldCryptoService';
import { MvaultContainer } from '../crypto/MvaultContainer';
import { assertNoProhibitedFields } from '../crypto/prohibitedFields';
import { IVaultItemsSyncClient } from '../cards/CardUseCases';
import { VaultKeyManager } from '../vault/VaultKeyManager';
import { LocalVaultItemRow, LocalVaultStorage } from '../../infrastructure/storage/LocalVaultDatabase';
import {
  AllowedAttachmentMimeType,
  AttachmentMetadata,
  DocumentInput,
  DocumentSecretPayload,
  DocumentSummary,
  maskDocumentNumber,
  validateAttachmentFile,
  validateDocumentInput,
} from './DocumentModels';

export interface IEncryptedAttachmentStore {
  saveMvaultFile(attachmentId: string, mvaultBytes: Uint8Array): Promise<string>;
  readMvaultFile(attachmentId: string): Promise<Uint8Array | null>;
  deleteMvaultFile(attachmentId: string): Promise<void>;
}

export interface IPreviewTempStorage {
  writeTempPreview(attachmentId: string, plainBytes: Uint8Array, contentType: string): Promise<string>;
  cleanupTempPreview(tempPath: string): Promise<void>;
  cleanupAllPreviews(): Promise<void>;
}

export interface IAttachmentsSyncClient {
  uploadAttachment(input: {
    attachmentId: string;
    vaultItemId: string;
    contentType: string;
    mvaultContainer: Uint8Array;
  }): Promise<void>;
  downloadAttachment(attachmentId: string): Promise<Uint8Array>;
  deleteAttachment(attachmentId: string): Promise<void>;
}

export class DocumentUseCases {
  private readonly attachmentsByDoc = new Map<string, AttachmentMetadata[]>();

  constructor(
    private readonly vaultKeys: VaultKeyManager,
    private readonly fieldCrypto: FieldCryptoService,
    private readonly mvault: MvaultContainer,
    private readonly localDb: LocalVaultStorage,
    private readonly localFiles: IEncryptedAttachmentStore,
    private readonly previewStorage: IPreviewTempStorage,
    private readonly userId: string,
    private readonly generateUuid: () => string,
    private readonly itemsSync?: IVaultItemsSyncClient,
    private readonly attachmentsSync?: IAttachmentsSyncClient,
  ) {}

  async addDocument(input: DocumentInput, keyVersion = 1): Promise<DocumentSummary> {
    assertNoProhibitedFields(input);
    validateDocumentInput(input);

    const dek = this.vaultKeys.getActiveDek();
    const vaultItemId = this.generateUuid();
    const maskedNumber = maskDocumentNumber(input.documentNumber);

    const payload: DocumentSecretPayload = {
      issuingAuthority: input.issuingAuthority?.trim() || undefined,
      documentNumber: input.documentNumber?.trim() || undefined,
      issueDate: input.issueDate || undefined,
      expiryDate: input.expiryDate || undefined,
      notes: input.notes?.trim() || undefined,
    };

    const envelope = await this.fieldCrypto.encryptJson(
      dek,
      keyVersion,
      { recordId: vaultItemId, fieldName: 'payload', schemaVersion: 1, purpose: 'document' },
      payload,
    );

    const nowIso = new Date().toISOString();
    const row: LocalVaultItemRow = {
      vaultItemId,
      itemType: 'IdentityDocument',
      category: input.category,
      displayName: input.displayName.trim(),
      envelope,
      maskedIdentifier: maskedNumber,
      lastFour: null,
      expiryDate: input.expiryDate ?? null,
      updatedAtUtc: nowIso,
      archivedAtUtc: null,
      deletedAtUtc: null,
    };

    await this.localDb.upsertVaultItem(row);
    this.attachmentsByDoc.set(vaultItemId, []);

    if (this.itemsSync) {
      await this.itemsSync.createItem({
        vaultItemId,
        itemType: 'IdentityDocument',
        category: input.category,
        displayName: input.displayName.trim(),
        envelope,
        maskedIdentifier: maskedNumber ?? undefined,
        expiryDate: input.expiryDate,
      });
    }

    return {
      vaultItemId,
      category: input.category,
      displayName: input.displayName.trim(),
      maskedNumber,
      expiryDate: input.expiryDate ?? null,
      attachmentCount: 0,
      updatedAt: nowIso,
    };
  }

  async revealDocumentSecrets(vaultItemId: string): Promise<DocumentSecretPayload> {
    const row = await this.localDb.getVaultItem(vaultItemId);
    if (!row || row.deletedAtUtc) {
      throw new Error('Document not found.');
    }
    const dek = this.vaultKeys.getActiveDek();
    return this.fieldCrypto.decryptJson<DocumentSecretPayload>(
      dek,
      { recordId: vaultItemId, fieldName: 'payload', schemaVersion: row.envelope.schemaVersion, purpose: 'document' },
      row.envelope,
    );
  }

  async attachEncryptedFile(
    vaultItemId: string,
    contentType: AllowedAttachmentMimeType,
    plainFileBytes: Uint8Array,
    keyVersion = 1,
  ): Promise<AttachmentMetadata> {
    validateAttachmentFile(contentType, plainFileBytes.byteLength);

    const parent = await this.localDb.getVaultItem(vaultItemId);
    if (!parent || parent.deletedAtUtc) {
      throw new Error('Parent document not found.');
    }

    const dek = this.vaultKeys.getActiveDek();
    const attachmentId = this.generateUuid();

    const mvaultBytes = await this.mvault.encryptFileBytes(
      dek,
      keyVersion,
      { attachmentId, userId: this.userId },
      plainFileBytes,
    );

    await this.localFiles.saveMvaultFile(attachmentId, mvaultBytes);

    if (this.attachmentsSync) {
      await this.attachmentsSync.uploadAttachment({
        attachmentId,
        vaultItemId,
        contentType,
        mvaultContainer: mvaultBytes,
      });
    }

    const meta: AttachmentMetadata = {
      attachmentId,
      vaultItemId,
      contentType,
      encryptedSizeBytes: mvaultBytes.byteLength,
      keyVersion,
      createdAt: new Date().toISOString(),
    };

    const list = this.attachmentsByDoc.get(vaultItemId) ?? [];
    list.push(meta);
    this.attachmentsByDoc.set(vaultItemId, list);

    return meta;
  }

  async openAttachmentPreview(
    attachment: AttachmentMetadata,
  ): Promise<{ tempPreviewPath: string; cleanup: () => Promise<void> }> {
    const dek = this.vaultKeys.getActiveDek();

    let mvaultBytes = await this.localFiles.readMvaultFile(attachment.attachmentId);
    if (!mvaultBytes && this.attachmentsSync) {
      mvaultBytes = await this.attachmentsSync.downloadAttachment(attachment.attachmentId);
      await this.localFiles.saveMvaultFile(attachment.attachmentId, mvaultBytes);
    }
    if (!mvaultBytes) {
      throw new Error('Encrypted attachment not found.');
    }

    const { plaintext } = await this.mvault.decryptFileBytes(
      dek,
      { attachmentId: attachment.attachmentId, userId: this.userId },
      mvaultBytes,
    );

    const tempPreviewPath = await this.previewStorage.writeTempPreview(
      attachment.attachmentId,
      plaintext,
      attachment.contentType,
    );

    return {
      tempPreviewPath,
      cleanup: async () => {
        await this.previewStorage.cleanupTempPreview(tempPreviewPath);
      },
    };
  }

  async deleteAttachment(vaultItemId: string, attachmentId: string): Promise<void> {
    await this.localFiles.deleteMvaultFile(attachmentId);
    if (this.attachmentsSync) {
      await this.attachmentsSync.deleteAttachment(attachmentId);
    }
    const list = this.attachmentsByDoc.get(vaultItemId) ?? [];
    this.attachmentsByDoc.set(
      vaultItemId,
      list.filter(a => a.attachmentId !== attachmentId),
    );
  }
}
