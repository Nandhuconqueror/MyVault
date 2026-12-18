import { FieldCryptoService, utf8Encode } from '../src/domain/crypto/FieldCryptoService';
import { MvaultContainer } from '../src/domain/crypto/MvaultContainer';
import {
  DocumentUseCases,
  IAttachmentsSyncClient,
  IEncryptedAttachmentStore,
  IPreviewTempStorage,
} from '../src/domain/documents/DocumentUseCases';
import { IRandomBytesGenerator, ISecureKeyStore } from '../src/domain/vault/types';
import { VaultKeyManager } from '../src/domain/vault/VaultKeyManager';
import { SubtleAesGcmAdapter } from '../src/infrastructure/crypto/SubtleAesGcmAdapter';
import { LocalVaultStorage } from '../src/infrastructure/storage/LocalVaultDatabase';

class MemoryStore implements ISecureKeyStore {
  private m = new Map<string, string>();
  async setSecret(k: string, v: string) {
    this.m.set(k, v);
  }
  async getSecret(k: string) {
    return this.m.get(k) ?? null;
  }
  async deleteSecret(k: string) {
    this.m.delete(k);
  }
}

class SeqRng implements IRandomBytesGenerator {
  private seed = 5;
  generateBytes(length: number): Uint8Array {
    const out = new Uint8Array(length);
    for (let i = 0; i < length; i++) {
      out[i] = (this.seed + i) % 256;
    }
    this.seed += 23;
    return out;
  }
}

describe('DocumentUseCases', () => {
  async function setup() {
    const store = new MemoryStore();
    const vaultKeys = new VaultKeyManager(store, new SeqRng(), async (p, s) => `${p}:${s}`);
    await vaultKeys.initializeVault('123456');

    const localDb = new LocalVaultStorage();
    await localDb.open(vaultKeys.getActiveSqlCipherKey());

    const mvaultFiles = new Map<string, Uint8Array>();
    const localFiles: IEncryptedAttachmentStore = {
      saveMvaultFile: async (id, bytes) => {
        mvaultFiles.set(id, bytes);
        return `/private/${id}.mvault`;
      },
      readMvaultFile: async id => mvaultFiles.get(id) ?? null,
      deleteMvaultFile: async id => {
        mvaultFiles.delete(id);
      },
    };

    const tempFiles = new Map<string, Uint8Array>();
    const previewStorage: IPreviewTempStorage = {
      writeTempPreview: async (id, bytes) => {
        const path = `/tmp/preview-${id}`;
        tempFiles.set(path, bytes);
        return path;
      },
      cleanupTempPreview: async path => {
        tempFiles.delete(path);
      },
      cleanupAllPreviews: async () => {
        tempFiles.clear();
      },
    };

    const uploadedContainers = new Map<string, Uint8Array>();
    const attachmentsSync: IAttachmentsSyncClient = {
      uploadAttachment: async input => {
        uploadedContainers.set(input.attachmentId, input.mvaultContainer);
      },
      downloadAttachment: async id => {
        const found = uploadedContainers.get(id);
        if (!found) throw new Error('Not found');
        return found;
      },
      deleteAttachment: async id => {
        uploadedContainers.delete(id);
      },
    };

    const adapter = new SubtleAesGcmAdapter();
    let seq = 1;
    const docs = new DocumentUseCases(
      vaultKeys,
      new FieldCryptoService(adapter),
      new MvaultContainer(adapter),
      localDb,
      localFiles,
      previewStorage,
      'user-1',
      () => `doc-id-${seq++}`,
      undefined,
      attachmentsSync,
    );

    return { docs, localDb, mvaultFiles, tempFiles, uploadedContainers };
  }

  it('creates document with masked number and encrypts/previews/cleans up .mvault attachment', async () => {
    const { docs, localDb, mvaultFiles, tempFiles, uploadedContainers } = await setup();

    const summary = await docs.addDocument({
      category: 'PAN',
      displayName: 'Personal PAN',
      issuingAuthority: 'Income Tax Department',
      documentNumber: 'ABCDE1234F',
    });

    expect(summary.maskedNumber).toBe('•••• 234F');
    const row = await localDb.getVaultItem(summary.vaultItemId);
    expect(row?.envelope.ciphertextBase64).not.toContain('ABCDE1234F');

    const revealed = await docs.revealDocumentSecrets(summary.vaultItemId);
    expect(revealed.documentNumber).toBe('ABCDE1234F');

    const plainPdf = utf8Encode('%PDF-1.7-secret-pan-scan');
    const att = await docs.attachEncryptedFile(summary.vaultItemId, 'application/pdf', plainPdf);

    // Local & uploaded files must be .mvault ciphertext, never plaintext PDF
    const savedBytes = mvaultFiles.get(att.attachmentId)!;
    expect(String.fromCharCode(...savedBytes.slice(0, 4))).toBe('MVLT');
    expect(uploadedContainers.has(att.attachmentId)).toBe(true);

    // Open preview -> decrypts to temp storage -> cleanup wipes it
    const preview = await docs.openAttachmentPreview(att);
    expect(tempFiles.has(preview.tempPreviewPath)).toBe(true);
    expect(Array.from(tempFiles.get(preview.tempPreviewPath)!)).toEqual(Array.from(plainPdf));

    await preview.cleanup();
    expect(tempFiles.size).toBe(0);

    // Delete attachment
    await docs.deleteAttachment(summary.vaultItemId, att.attachmentId);
    expect(mvaultFiles.size).toBe(0);
    expect(uploadedContainers.size).toBe(0);
  });

  it('rejects unsupported attachment MIME types and empty files', async () => {
    const { docs } = await setup();
    const summary = await docs.addDocument({ category: 'Other', displayName: 'Notes' });

    await expect(
      docs.attachEncryptedFile(
        summary.vaultItemId,
        'application/x-msdownload' as unknown as 'application/pdf',
        utf8Encode('exe'),
      ),
    ).rejects.toThrow('Unsupported attachment file type');

    await expect(
      docs.attachEncryptedFile(summary.vaultItemId, 'application/pdf', new Uint8Array(0)),
    ).rejects.toThrow('empty');
  });
});
