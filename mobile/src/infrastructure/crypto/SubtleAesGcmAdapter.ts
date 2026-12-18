import {
  AesGcmCipherResult,
  AesGcmDecryptInput,
  AesGcmEncryptInput,
  AUTH_TAG_LENGTH_BYTES,
  ICryptoAdapter,
  KEY_LENGTH_BYTES,
  NONCE_LENGTH_BYTES,
} from '../../domain/crypto/types';

interface SubtleCryptoLike {
  importKey(
    format: 'raw',
    keyData: ArrayBuffer,
    algorithm: { name: string },
    extractable: boolean,
    keyUsages: string[],
  ): Promise<unknown>;
  encrypt(
    algorithm: {
      name: string;
      iv: ArrayBuffer;
      additionalData: ArrayBuffer;
      tagLength: number;
    },
    key: unknown,
    data: ArrayBuffer,
  ): Promise<ArrayBuffer>;
  decrypt(
    algorithm: {
      name: string;
      iv: ArrayBuffer;
      additionalData: ArrayBuffer;
      tagLength: number;
    },
    key: unknown,
    data: ArrayBuffer,
  ): Promise<ArrayBuffer>;
}

function getSubtle(): SubtleCryptoLike {
  const g = globalThis as unknown as {
    crypto?: { subtle?: SubtleCryptoLike };
  };
  if (g.crypto?.subtle) {
    return g.crypto.subtle;
  }
  // Node.js >= 20 fallback (used in Jest test environment)
  const nodeCrypto = require('crypto');
  if (nodeCrypto?.webcrypto?.subtle) {
    return nodeCrypto.webcrypto.subtle as SubtleCryptoLike;
  }
  throw new Error('WebCrypto SubtleCrypto is unavailable in this runtime.');
}

function generateRandomNonce(): Uint8Array {
  const nonce = new Uint8Array(NONCE_LENGTH_BYTES);
  const g = globalThis as unknown as {
    crypto?: { getRandomValues?: (arr: Uint8Array) => Uint8Array };
  };
  if (g.crypto?.getRandomValues) {
    return g.crypto.getRandomValues(nonce);
  }
  const nodeCrypto = require('crypto');
  return new Uint8Array(nodeCrypto.randomBytes(NONCE_LENGTH_BYTES));
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

/**
 * AES-256-GCM adapter backed by SubtleCrypto (native WebCrypto / react-native-quick-crypto).
 */
export class SubtleAesGcmAdapter implements ICryptoAdapter {
  async encryptAes256Gcm(input: AesGcmEncryptInput): Promise<AesGcmCipherResult> {
    if (input.key.length !== KEY_LENGTH_BYTES) {
      throw new Error('Expected 256-bit key.');
    }

    const subtle = getSubtle();
    const nonce = generateRandomNonce();
    const cryptoKey = await subtle.importKey(
      'raw',
      toArrayBuffer(input.key),
      { name: 'AES-GCM' },
      false,
      ['encrypt'],
    );

    const encryptedBuffer = await subtle.encrypt(
      {
        name: 'AES-GCM',
        iv: toArrayBuffer(nonce),
        additionalData: toArrayBuffer(input.aad),
        tagLength: AUTH_TAG_LENGTH_BYTES * 8,
      },
      cryptoKey,
      toArrayBuffer(input.plaintext),
    );

    const combined = new Uint8Array(encryptedBuffer);
    const splitAt = combined.length - AUTH_TAG_LENGTH_BYTES;
    return {
      nonce,
      ciphertext: combined.slice(0, splitAt),
      authTag: combined.slice(splitAt),
    };
  }

  async decryptAes256Gcm(input: AesGcmDecryptInput): Promise<Uint8Array> {
    if (input.key.length !== KEY_LENGTH_BYTES) {
      throw new Error('Expected 256-bit key.');
    }
    if (input.nonce.length !== NONCE_LENGTH_BYTES) {
      throw new Error('Expected 96-bit nonce.');
    }
    if (input.authTag.length !== AUTH_TAG_LENGTH_BYTES) {
      throw new Error('Expected 128-bit auth tag.');
    }

    const subtle = getSubtle();
    const cryptoKey = await subtle.importKey(
      'raw',
      toArrayBuffer(input.key),
      { name: 'AES-GCM' },
      false,
      ['decrypt'],
    );

    const combined = new Uint8Array(input.ciphertext.length + input.authTag.length);
    combined.set(input.ciphertext, 0);
    combined.set(input.authTag, input.ciphertext.length);

    const decryptedBuffer = await subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: toArrayBuffer(input.nonce),
        additionalData: toArrayBuffer(input.aad),
        tagLength: AUTH_TAG_LENGTH_BYTES * 8,
      },
      cryptoKey,
      toArrayBuffer(combined),
    );

    return new Uint8Array(decryptedBuffer);
  }
}
