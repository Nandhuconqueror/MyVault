import { assertNoProhibitedFields } from './prohibitedFields';
import {
  ALGORITHM_AES_256_GCM,
  EncryptedEnvelope,
  ICryptoAdapter,
  KEY_LENGTH_BYTES,
} from './types';

export function utf8Encode(text: string): Uint8Array {
  const bytes: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      /* eslint-disable no-bitwise */
      bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    } else {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
      /* eslint-enable no-bitwise */
    }
  }
  return new Uint8Array(bytes);
}

export function utf8Decode(bytes: Uint8Array): string {
  let out = '';
  let i = 0;
  while (i < bytes.length) {
    const b0 = bytes[i++];
    if (b0 < 0x80) {
      out += String.fromCharCode(b0);
    } else if (b0 < 0xe0) {
      const b1 = bytes[i++];
      /* eslint-disable no-bitwise */
      out += String.fromCharCode(((b0 & 0x1f) << 6) | (b1 & 0x3f));
    } else {
      const b1 = bytes[i++];
      const b2 = bytes[i++];
      out += String.fromCharCode(((b0 & 0x0f) << 12) | ((b1 & 0x3f) << 6) | (b2 & 0x3f));
      /* eslint-enable no-bitwise */
    }
  }
  return out;
}

const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function bytesToBase64(bytes: Uint8Array): string {
  /* eslint-disable no-bitwise */
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triplet = (b0 << 16) | (b1 << 8) | b2;
    out += B64_CHARS[(triplet >> 18) & 63];
    out += B64_CHARS[(triplet >> 12) & 63];
    out += i + 1 < bytes.length ? B64_CHARS[(triplet >> 6) & 63] : '=';
    out += i + 2 < bytes.length ? B64_CHARS[triplet & 63] : '=';
  }
  /* eslint-enable no-bitwise */
  return out;
}

export function base64ToBytes(b64: string): Uint8Array {
  /* eslint-disable no-bitwise */
  const clean = b64.replace(/[=]+$/, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let p = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const c0 = B64_CHARS.indexOf(clean[i]);
    const c1 = B64_CHARS.indexOf(clean[i + 1]);
    const c2 = i + 2 < clean.length ? B64_CHARS.indexOf(clean[i + 2]) : 0;
    const c3 = i + 3 < clean.length ? B64_CHARS.indexOf(clean[i + 3]) : 0;
    const triplet = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3;
    out[p++] = (triplet >> 16) & 0xff;
    if (i + 2 < clean.length) out[p++] = (triplet >> 8) & 0xff;
    if (i + 3 < clean.length) out[p++] = triplet & 0xff;
  }
  /* eslint-enable no-bitwise */
  return out;
}

export interface AadContext {
  recordId: string;
  fieldName: string;
  schemaVersion: number;
  purpose: string;
}

export function buildCanonicalAad(ctx: AadContext): Uint8Array {
  if (!ctx.recordId || !ctx.fieldName || !ctx.purpose) {
    throw new Error('AAD context requires recordId, fieldName, and purpose.');
  }
  return utf8Encode(`${ctx.recordId}|${ctx.fieldName}|v${ctx.schemaVersion}|${ctx.purpose}`);
}

export class FieldCryptoService {
  constructor(private readonly crypto: ICryptoAdapter) {}

  async encryptJson<T>(
    dek: Uint8Array,
    keyVersion: number,
    aadCtx: AadContext,
    payload: T,
  ): Promise<EncryptedEnvelope> {
    if (dek.length !== KEY_LENGTH_BYTES) {
      throw new Error('Invalid DEK length; expected 256-bit key.');
    }
    assertNoProhibitedFields(payload);

    const plaintext = utf8Encode(JSON.stringify(payload));
    const aad = buildCanonicalAad(aadCtx);
    const { nonce, authTag, ciphertext } = await this.crypto.encryptAes256Gcm({
      key: dek,
      plaintext,
      aad,
    });

    return {
      ciphertextBase64: bytesToBase64(ciphertext),
      nonceBase64: bytesToBase64(nonce),
      authTagBase64: bytesToBase64(authTag),
      algorithm: ALGORITHM_AES_256_GCM,
      keyVersion,
      schemaVersion: aadCtx.schemaVersion,
    };
  }

  async decryptJson<T>(
    dek: Uint8Array,
    aadCtx: AadContext,
    envelope: EncryptedEnvelope,
  ): Promise<T> {
    if (dek.length !== KEY_LENGTH_BYTES) {
      throw new Error('Invalid DEK length; expected 256-bit key.');
    }
    if (envelope.algorithm !== ALGORITHM_AES_256_GCM) {
      throw new Error(`Unsupported algorithm: ${envelope.algorithm}`);
    }

    const aad = buildCanonicalAad(aadCtx);
    const plaintext = await this.crypto.decryptAes256Gcm({
      key: dek,
      nonce: base64ToBytes(envelope.nonceBase64),
      authTag: base64ToBytes(envelope.authTagBase64),
      ciphertext: base64ToBytes(envelope.ciphertextBase64),
      aad,
    });

    return JSON.parse(utf8Decode(plaintext)) as T;
  }
}
