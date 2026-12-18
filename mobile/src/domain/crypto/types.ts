export const ALGORITHM_AES_256_GCM = 'AES-256-GCM' as const;
export const NONCE_LENGTH_BYTES = 12; // 96-bit
export const AUTH_TAG_LENGTH_BYTES = 16; // 128-bit
export const KEY_LENGTH_BYTES = 32; // 256-bit

export interface AesGcmEncryptInput {
  key: Uint8Array;
  plaintext: Uint8Array;
  aad: Uint8Array;
}

export interface AesGcmDecryptInput {
  key: Uint8Array;
  nonce: Uint8Array;
  authTag: Uint8Array;
  ciphertext: Uint8Array;
  aad: Uint8Array;
}

export interface AesGcmCipherResult {
  nonce: Uint8Array;
  authTag: Uint8Array;
  ciphertext: Uint8Array;
}

export interface EncryptedEnvelope {
  ciphertextBase64: string;
  nonceBase64: string;
  authTagBase64: string;
  algorithm: typeof ALGORITHM_AES_256_GCM;
  keyVersion: number;
  schemaVersion: number;
}

export interface ICryptoAdapter {
  encryptAes256Gcm(input: AesGcmEncryptInput): Promise<AesGcmCipherResult>;
  decryptAes256Gcm(input: AesGcmDecryptInput): Promise<Uint8Array>;
}
