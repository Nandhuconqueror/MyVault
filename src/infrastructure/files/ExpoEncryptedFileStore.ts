import { Directory, File, Paths } from 'expo-file-system';

import { generateId } from '@/src/core/utils/uuid';
import { EncryptionService } from '@/src/infrastructure/security/encryption/EncryptionService';

import {
  EncryptedFileStore,
  TemporaryPreviewHandle,
} from './EncryptedFileStore';
import { decodeVaultBlob, encodeVaultBlob } from './vaultBlobFormat';

const VAULT_DIR_NAME = 'vault_blobs';
const PREVIEW_DIR_NAME = 'vault_preview';

function sanitizeExtension(extension: string): string {
  const cleaned = extension.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  return cleaned || 'bin';
}

export class ExpoEncryptedFileStore implements EncryptedFileStore {
  constructor(private readonly encryption: EncryptionService) {}

  private getVaultDir(): Directory {
    const dir = new Directory(Paths.document, VAULT_DIR_NAME);
    if (!dir.exists) {
      dir.create({ intermediates: true, idempotent: true });
    }
    return dir;
  }

  private getPreviewDir(): Directory {
    const dir = new Directory(Paths.cache, PREVIEW_DIR_NAME);
    if (!dir.exists) {
      dir.create({ intermediates: true, idempotent: true });
    }
    return dir;
  }

  async saveEncryptedFile(sourceUri: string): Promise<string> {
    const sourceFile = new File(sourceUri);
    const plaintextBytes = await sourceFile.bytes();

    const encrypted = await this.encryption.encryptBytes(plaintextBytes);
    const blob = encodeVaultBlob({
      encryptionVersion: encrypted.encryptionVersion,
      keyVersion: encrypted.keyVersion,
      nonce: encrypted.nonce,
      authTag: encrypted.authTag,
      ciphertext: encrypted.ciphertext,
    });

    const opaqueFileId = `${generateId()}.vault`;
    const targetFile = new File(this.getVaultDir(), opaqueFileId);
    targetFile.create({ overwrite: true });
    targetFile.write(blob);

    // Best-effort cleanup of app-controlled cache copy from document picker
    if (sourceUri.startsWith(Paths.cache.uri) && sourceFile.exists) {
      try {
        sourceFile.delete();
      } catch {
        // Ignore cleanup failure for picker cache
      }
    }

    return opaqueFileId;
  }

  async readDecryptedBytes(opaqueFileId: string): Promise<Uint8Array> {
    const encryptedFile = new File(this.getVaultDir(), opaqueFileId);
    if (!encryptedFile.exists) {
      throw new Error('Encrypted document file not found');
    }

    const blob = await encryptedFile.bytes();
    const parts = decodeVaultBlob(blob);

    return this.encryption.decryptBytes(
      parts.ciphertext,
      parts.nonce,
      parts.authTag,
      parts.keyVersion,
      parts.encryptionVersion
    );
  }

  async createTemporaryPreviewFile(
    opaqueFileId: string,
    extension: string
  ): Promise<TemporaryPreviewHandle> {
    const decryptedBytes = await this.readDecryptedBytes(opaqueFileId);
    const tempFilename = `${generateId()}.${sanitizeExtension(extension)}`;
    const tempFile = new File(this.getPreviewDir(), tempFilename);

    tempFile.create({ overwrite: true });
    tempFile.write(decryptedBytes);

    return {
      uri: tempFile.uri,
      cleanup: () => {
        try {
          if (tempFile.exists) {
            tempFile.delete();
          }
        } catch {
          // Best-effort temp cleanup
        }
      },
    };
  }

  async deleteEncryptedFile(opaqueFileId: string): Promise<void> {
    const encryptedFile = new File(this.getVaultDir(), opaqueFileId);
    if (encryptedFile.exists) {
      encryptedFile.delete();
    }
  }

  async clearAllFiles(): Promise<void> {
    const vaultDir = new Directory(Paths.document, VAULT_DIR_NAME);
    if (vaultDir.exists) {
      vaultDir.delete();
    }
    const previewDir = new Directory(Paths.cache, PREVIEW_DIR_NAME);
    if (previewDir.exists) {
      previewDir.delete();
    }
  }
}
