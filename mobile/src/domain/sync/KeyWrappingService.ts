import { base64ToBytes, bytesToBase64, utf8Encode } from '../crypto/FieldCryptoService';
import { ICryptoAdapter, KEY_LENGTH_BYTES } from '../crypto/types';
import { IRandomBytesGenerator } from '../vault/types';

export const WRAPPING_ALGORITHM = 'PBKDF2-SHA256+AES-256-GCM' as const;
const DEFAULT_ITERATIONS = 100_000;

export interface WrappedKeyEnvelope {
  saltBase64: string;
  iterations: number;
  nonceBase64: string;
  authTagBase64: string;
  wrappedDekBase64: string;
  keyVersion: number;
  algorithm: typeof WRAPPING_ALGORITHM;
}

export type Pbkdf2Sha256Fn = (
  passphrase: string,
  salt: Uint8Array,
  iterations: number,
  keyLengthBytes: number,
) => Promise<Uint8Array>;

export class KeyWrappingService {
  constructor(
    private readonly crypto: ICryptoAdapter,
    private readonly rng: IRandomBytesGenerator,
    private readonly pbkdf2: Pbkdf2Sha256Fn,
    private readonly iterations = DEFAULT_ITERATIONS,
  ) {}

  async wrapDekWithPassphrase(
    userId: string,
    keyVersion: number,
    dek: Uint8Array,
    recoveryPassphrase: string,
  ): Promise<WrappedKeyEnvelope> {
    if (dek.length !== KEY_LENGTH_BYTES) {
      throw new Error('DEK must be 256 bits.');
    }
    if (recoveryPassphrase.length < 12) {
      throw new Error('Recovery passphrase must be at least 12 characters.');
    }

    const salt = this.rng.generateBytes(16);
    const kek = await this.pbkdf2(recoveryPassphrase, salt, this.iterations, KEY_LENGTH_BYTES);
    const aad = utf8Encode(`${userId}|key-wrap|v${keyVersion}`);

    const { nonce, authTag, ciphertext } = await this.crypto.encryptAes256Gcm({
      key: kek,
      plaintext: dek,
      aad,
    });

    kek.fill(0);

    return {
      saltBase64: bytesToBase64(salt),
      iterations: this.iterations,
      nonceBase64: bytesToBase64(nonce),
      authTagBase64: bytesToBase64(authTag),
      wrappedDekBase64: bytesToBase64(ciphertext),
      keyVersion,
      algorithm: WRAPPING_ALGORITHM,
    };
  }

  async unwrapDekWithPassphrase(
    userId: string,
    envelope: WrappedKeyEnvelope,
    recoveryPassphrase: string,
  ): Promise<Uint8Array> {
    if (envelope.algorithm !== WRAPPING_ALGORITHM) {
      throw new Error(`Unsupported wrapping algorithm: ${envelope.algorithm}`);
    }

    const salt = base64ToBytes(envelope.saltBase64);
    const kek = await this.pbkdf2(recoveryPassphrase, salt, envelope.iterations, KEY_LENGTH_BYTES);
    const aad = utf8Encode(`${userId}|key-wrap|v${envelope.keyVersion}`);

    try {
      return await this.crypto.decryptAes256Gcm({
        key: kek,
        nonce: base64ToBytes(envelope.nonceBase64),
        authTag: base64ToBytes(envelope.authTagBase64),
        ciphertext: base64ToBytes(envelope.wrappedDekBase64),
        aad,
      });
    } finally {
      kek.fill(0);
    }
  }
}
