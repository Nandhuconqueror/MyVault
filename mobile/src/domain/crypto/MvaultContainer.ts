import {
  AUTH_TAG_LENGTH_BYTES,
  ICryptoAdapter,
  KEY_LENGTH_BYTES,
  NONCE_LENGTH_BYTES,
} from './types';

export const MVAULT_MAGIC = new Uint8Array([0x4d, 0x56, 0x4c, 0x54]); // "MVLT"
export const MVAULT_FORMAT_VERSION = 0x01;
export const MVAULT_ALG_AES_256_GCM = 0x01;
export const MVAULT_HEADER_BYTES = 4 + 1 + 1 + 4 + NONCE_LENGTH_BYTES + AUTH_TAG_LENGTH_BYTES; // 38 bytes

export interface MvaultAttachmentAad {
  attachmentId: string;
  userId: string;
}

export function buildAttachmentAad(ctx: MvaultAttachmentAad): Uint8Array {
  if (!ctx.attachmentId || !ctx.userId) {
    throw new Error('Attachment AAD requires attachmentId and userId.');
  }
  const text = `${ctx.attachmentId}|${ctx.userId}|attachment|v1`;
  return Uint8Array.from(text, c => c.charCodeAt(0));
}

export interface DecodedMvaultHeader {
  formatVersion: number;
  algorithmId: number;
  keyVersion: number;
  nonce: Uint8Array;
  authTag: Uint8Array;
  ciphertext: Uint8Array;
}

export class MvaultContainer {
  constructor(private readonly crypto: ICryptoAdapter) {}

  async encryptFileBytes(
    dek: Uint8Array,
    keyVersion: number,
    aadCtx: MvaultAttachmentAad,
    plainBytes: Uint8Array,
  ): Promise<Uint8Array> {
    if (dek.length !== KEY_LENGTH_BYTES) {
      throw new Error('Invalid DEK length; expected 256-bit key.');
    }
    if (keyVersion <= 0) {
      throw new Error('keyVersion must be > 0.');
    }

    const aad = buildAttachmentAad(aadCtx);
    const { nonce, authTag, ciphertext } = await this.crypto.encryptAes256Gcm({
      key: dek,
      plaintext: plainBytes,
      aad,
    });

    if (nonce.length !== NONCE_LENGTH_BYTES || authTag.length !== AUTH_TAG_LENGTH_BYTES) {
      throw new Error('Unexpected nonce or authTag length from crypto adapter.');
    }

    const container = new Uint8Array(MVAULT_HEADER_BYTES + ciphertext.length);
    container.set(MVAULT_MAGIC, 0);
    container[4] = MVAULT_FORMAT_VERSION;
    container[5] = MVAULT_ALG_AES_256_GCM;

    const view = new DataView(container.buffer, container.byteOffset, container.byteLength);
    view.setUint32(6, keyVersion, false); // big-endian

    container.set(nonce, 10);
    container.set(authTag, 22);
    container.set(ciphertext, 38);

    return container;
  }

  async decryptFileBytes(
    dek: Uint8Array,
    aadCtx: MvaultAttachmentAad,
    containerBytes: Uint8Array,
  ): Promise<{ keyVersion: number; plaintext: Uint8Array }> {
    if (dek.length !== KEY_LENGTH_BYTES) {
      throw new Error('Invalid DEK length; expected 256-bit key.');
    }

    const decoded = MvaultContainer.parse(containerBytes);
    const aad = buildAttachmentAad(aadCtx);

    const plaintext = await this.crypto.decryptAes256Gcm({
      key: dek,
      nonce: decoded.nonce,
      authTag: decoded.authTag,
      ciphertext: decoded.ciphertext,
      aad,
    });

    return { keyVersion: decoded.keyVersion, plaintext };
  }

  static parse(containerBytes: Uint8Array): DecodedMvaultHeader {
    if (containerBytes.length <= MVAULT_HEADER_BYTES) {
      throw new Error('Invalid .mvault container: truncated or empty.');
    }

    for (let i = 0; i < MVAULT_MAGIC.length; i++) {
      if (containerBytes[i] !== MVAULT_MAGIC[i]) {
        throw new Error('Invalid .mvault container: bad magic header.');
      }
    }

    const formatVersion = containerBytes[4];
    if (formatVersion !== MVAULT_FORMAT_VERSION) {
      throw new Error(`Unsupported .mvault format version: ${formatVersion}`);
    }

    const algorithmId = containerBytes[5];
    if (algorithmId !== MVAULT_ALG_AES_256_GCM) {
      throw new Error(`Unsupported .mvault algorithm id: ${algorithmId}`);
    }

    const view = new DataView(
      containerBytes.buffer,
      containerBytes.byteOffset,
      containerBytes.byteLength,
    );
    const keyVersion = view.getUint32(6, false);
    if (keyVersion <= 0) {
      throw new Error('Invalid .mvault keyVersion.');
    }

    const nonce = containerBytes.slice(10, 22);
    const authTag = containerBytes.slice(22, 38);
    const ciphertext = containerBytes.slice(38);

    return {
      formatVersion,
      algorithmId,
      keyVersion,
      nonce,
      authTag,
      ciphertext,
    };
  }
}
