import { gcm } from '@noble/ciphers/aes.js';

import { VaultKeyStore } from '../keychain/VaultKeyStore';
import { base64ToBytes, bytesToBase64 } from './base64';
import {
  EncryptedBytesPayload,
  EncryptedPayload,
  EncryptionError,
  EncryptionService,
} from './EncryptionService';

const CURRENT_ENCRYPTION_VERSION = 1;
const NONCE_LENGTH_BYTES = 12;
const AUTH_TAG_LENGTH_BYTES = 16;

export type RandomBytesFn = (byteCount: number) => Promise<Uint8Array>;

export class AesGcmEncryptionService implements EncryptionService {
  private readonly encoder = new TextEncoder();
  private readonly decoder = new TextDecoder();

  constructor(
    private readonly keyStore: VaultKeyStore,
    private readonly randomBytes: RandomBytesFn
  ) {}

  async encryptString(plaintext: string): Promise<EncryptedPayload> {
    const bytes = this.encoder.encode(plaintext);
    const encrypted = await this.encryptBytes(bytes);

    return {
      ciphertext: bytesToBase64(encrypted.ciphertext),
      nonce: encrypted.nonce,
      authTag: encrypted.authTag,
      keyVersion: encrypted.keyVersion,
      encryptionVersion: encrypted.encryptionVersion,
    };
  }

  async decryptString(payload: EncryptedPayload): Promise<string> {
    let ciphertextBytes: Uint8Array;
    try {
      ciphertextBytes = base64ToBytes(payload.ciphertext);
    } catch {
      throw new EncryptionError('Invalid encrypted ciphertext encoding');
    }

    const plaintextBytes = await this.decryptBytes(
      ciphertextBytes,
      payload.nonce,
      payload.authTag,
      payload.keyVersion,
      payload.encryptionVersion
    );

    return this.decoder.decode(plaintextBytes);
  }

  async encryptBytes(plaintext: Uint8Array): Promise<EncryptedBytesPayload> {
    const { key, keyVersion } = await this.keyStore.getOrCreateActiveKey();
    if (key.length !== 32) {
      throw new EncryptionError('Invalid AES-256 key length');
    }

    const nonce = await this.randomBytes(NONCE_LENGTH_BYTES);
    if (nonce.length !== NONCE_LENGTH_BYTES) {
      throw new EncryptionError('Invalid GCM nonce length');
    }

    try {
      const cipher = gcm(key, nonce);
      const sealed = cipher.encrypt(plaintext);
      if (sealed.length < AUTH_TAG_LENGTH_BYTES) {
        throw new EncryptionError('Invalid sealed payload');
      }

      const ciphertext = sealed.slice(
        0,
        sealed.length - AUTH_TAG_LENGTH_BYTES
      );
      const authTag = sealed.slice(sealed.length - AUTH_TAG_LENGTH_BYTES);

      return {
        ciphertext,
        nonce: bytesToBase64(nonce),
        authTag: bytesToBase64(authTag),
        keyVersion,
        encryptionVersion: CURRENT_ENCRYPTION_VERSION,
      };
    } catch (error) {
      if (error instanceof EncryptionError) {
        throw error;
      }
      throw new EncryptionError('Encryption failed');
    }
  }

  async decryptBytes(
    ciphertext: Uint8Array,
    nonce: string,
    authTag: string,
    keyVersion: number,
    encryptionVersion: number
  ): Promise<Uint8Array> {
    if (encryptionVersion !== CURRENT_ENCRYPTION_VERSION) {
      throw new EncryptionError(
        `Unsupported encryption version: ${encryptionVersion}`
      );
    }

    const key = await this.keyStore.getKeyByVersion(keyVersion);
    if (!key || key.length !== 32) {
      throw new EncryptionError('Encryption key unavailable for decryption');
    }

    let nonceBytes: Uint8Array;
    let authTagBytes: Uint8Array;
    try {
      nonceBytes = base64ToBytes(nonce);
      authTagBytes = base64ToBytes(authTag);
    } catch {
      throw new EncryptionError('Malformed nonce or authentication tag');
    }

    if (
      nonceBytes.length !== NONCE_LENGTH_BYTES ||
      authTagBytes.length !== AUTH_TAG_LENGTH_BYTES
    ) {
      throw new EncryptionError('Invalid nonce or authentication tag length');
    }

    const combined = new Uint8Array(ciphertext.length + authTagBytes.length);
    combined.set(ciphertext, 0);
    combined.set(authTagBytes, ciphertext.length);

    try {
      const cipher = gcm(key, nonceBytes);
      return cipher.decrypt(combined);
    } catch {
      throw new EncryptionError('Authentication or decryption failed');
    }
  }
}
