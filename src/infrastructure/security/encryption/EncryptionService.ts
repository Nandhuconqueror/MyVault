export interface EncryptedPayload {
  ciphertext: string;
  nonce: string;
  authTag: string;
  keyVersion: number;
  encryptionVersion: number;
}

export interface EncryptedBytesPayload {
  ciphertext: Uint8Array;
  nonce: string;
  authTag: string;
  keyVersion: number;
  encryptionVersion: number;
}

export class EncryptionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EncryptionError';
  }
}

export interface EncryptionService {
  encryptString(plaintext: string): Promise<EncryptedPayload>;
  decryptString(payload: EncryptedPayload): Promise<string>;
  encryptBytes(plaintext: Uint8Array): Promise<EncryptedBytesPayload>;
  decryptBytes(
    ciphertext: Uint8Array,
    nonce: string,
    authTag: string,
    keyVersion: number,
    encryptionVersion: number
  ): Promise<Uint8Array>;
}
