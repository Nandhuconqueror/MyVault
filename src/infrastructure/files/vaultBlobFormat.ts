import {
  base64ToBytes,
  bytesToBase64,
} from '@/src/infrastructure/security/encryption/base64';
import { EncryptionError } from '@/src/infrastructure/security/encryption/EncryptionService';

const MAGIC = new Uint8Array([0x4d, 0x56, 0x4c, 0x54]); // "MVLT"
const NONCE_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;
const HEADER_LENGTH = 4 + 1 + 4 + NONCE_LENGTH + AUTH_TAG_LENGTH; // 37 bytes

export interface VaultBlobParts {
  encryptionVersion: number;
  keyVersion: number;
  nonce: string;
  authTag: string;
  ciphertext: Uint8Array;
}

export function encodeVaultBlob(parts: VaultBlobParts): Uint8Array {
  const nonceBytes = base64ToBytes(parts.nonce);
  const authTagBytes = base64ToBytes(parts.authTag);

  if (
    nonceBytes.length !== NONCE_LENGTH ||
    authTagBytes.length !== AUTH_TAG_LENGTH
  ) {
    throw new EncryptionError('Invalid nonce or auth tag length for vault blob');
  }

  const output = new Uint8Array(HEADER_LENGTH + parts.ciphertext.length);
  const view = new DataView(output.buffer);

  output.set(MAGIC, 0);
  view.setUint8(4, parts.encryptionVersion);
  view.setUint32(5, parts.keyVersion, false);
  output.set(nonceBytes, 9);
  output.set(authTagBytes, 9 + NONCE_LENGTH);
  output.set(parts.ciphertext, HEADER_LENGTH);

  return output;
}

export function decodeVaultBlob(blob: Uint8Array): VaultBlobParts {
  if (blob.length < HEADER_LENGTH) {
    throw new EncryptionError('Corrupt encrypted document blob');
  }

  for (let i = 0; i < MAGIC.length; i++) {
    if (blob[i] !== MAGIC[i]) {
      throw new EncryptionError('Invalid encrypted document header');
    }
  }

  const view = new DataView(blob.buffer, blob.byteOffset, blob.byteLength);
  const encryptionVersion = view.getUint8(4);
  const keyVersion = view.getUint32(5, false);
  const nonceBytes = blob.slice(9, 9 + NONCE_LENGTH);
  const authTagBytes = blob.slice(9 + NONCE_LENGTH, HEADER_LENGTH);
  const ciphertext = blob.slice(HEADER_LENGTH);

  return {
    encryptionVersion,
    keyVersion,
    nonce: bytesToBase64(nonceBytes),
    authTag: bytesToBase64(authTagBytes),
    ciphertext,
  };
}
