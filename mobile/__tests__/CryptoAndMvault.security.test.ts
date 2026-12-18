import {
  base64ToBytes,
  bytesToBase64,
  FieldCryptoService,
  utf8Encode,
} from '../src/domain/crypto/FieldCryptoService';
import { MvaultContainer } from '../src/domain/crypto/MvaultContainer';
import { SubtleAesGcmAdapter } from '../src/infrastructure/crypto/SubtleAesGcmAdapter';
import { LocalVaultStorage } from '../src/infrastructure/storage/LocalVaultDatabase';

function flipFirstByteBase64(b64: string, mask: number): string {
  const bytes = base64ToBytes(b64);
  /* eslint-disable no-bitwise */
  bytes[0] = bytes[0] ^ mask;
  /* eslint-enable no-bitwise */
  return bytesToBase64(bytes);
}

describe('Phase 3 Cryptography & Secure Storage Security Tests', () => {
  const adapter = new SubtleAesGcmAdapter();
  const fieldCrypto = new FieldCryptoService(adapter);
  const mvault = new MvaultContainer(adapter);

  const dek = Uint8Array.from({ length: 32 }, (_, i) => (i * 7 + 3) % 256);
  const dbKey = Uint8Array.from({ length: 32 }, (_, i) => (i * 11 + 5) % 256);

  it('encrypts and decrypts JSON payloads with AAD and leaks no plaintext in ciphertext', async () => {
    const aad = { recordId: 'item-1', fieldName: 'payload', schemaVersion: 1, purpose: 'card' };
    const secretPayload = { cardNumber: '4111222233334444', holder: 'Nandha Kumar' };

    const env = await fieldCrypto.encryptJson(dek, 1, aad, secretPayload);
    expect(env.ciphertextBase64).not.toContain('4111222233334444');
    expect(env.ciphertextBase64).not.toContain('Nandha');
    expect(env.algorithm).toBe('AES-256-GCM');
    expect(env.keyVersion).toBe(1);

    const decrypted = await fieldCrypto.decryptJson<typeof secretPayload>(dek, aad, env);
    expect(decrypted).toEqual(secretPayload);
  });

  it('generates unique 96-bit nonces across repeated encryptions of identical plaintext', async () => {
    const aad = { recordId: 'item-2', fieldName: 'payload', schemaVersion: 1, purpose: 'doc' };
    const nonces = new Set<string>();

    for (let i = 0; i < 20; i++) {
      const env = await fieldCrypto.encryptJson(dek, 1, aad, { docNumber: 'ABCDE1234F' });
      nonces.add(env.nonceBase64);
    }

    expect(nonces.size).toBe(20);
  });

  it('fails decryption when ciphertext, authTag, or AAD is tampered', async () => {
    const aad = { recordId: 'item-3', fieldName: 'payload', schemaVersion: 1, purpose: 'doc' };
    const env = await fieldCrypto.encryptJson(dek, 1, aad, { docNumber: 'ABCDE1234F' });

    // 1. Wrong recordId in AAD
    await expect(
      fieldCrypto.decryptJson(dek, { ...aad, recordId: 'item-other' }, env),
    ).rejects.toThrow();

    // 2. Tampered authTag
    const badTag = {
      ...env,
      authTagBase64: flipFirstByteBase64(env.authTagBase64, 0xff),
    };
    await expect(fieldCrypto.decryptJson(dek, aad, badTag)).rejects.toThrow();

    // 3. Tampered ciphertext
    const badCipher = {
      ...env,
      ciphertextBase64: flipFirstByteBase64(env.ciphertextBase64, 0x01),
    };
    await expect(fieldCrypto.decryptJson(dek, aad, badCipher)).rejects.toThrow();
  });

  it('rejects prohibited fields (CVV, PIN, OTP, bankingPassword) before encryption', async () => {
    const aad = { recordId: 'card-1', fieldName: 'payload', schemaVersion: 1, purpose: 'card' };

    for (const bad of [
      { cvv: '123' },
      { CVC: '999' },
      { atmPin: '1234' },
      { upiPin: '123456' },
      { otp: '654321' },
      { bankingPassword: 'secret' },
    ]) {
      await expect(fieldCrypto.encryptJson(dek, 1, aad, bad)).rejects.toThrow('Prohibited security field');
    }
  });

  it('encodes and decodes .mvault binary container and rejects cross-user AAD or tampering', async () => {
    const plainPdf = utf8Encode('%PDF-1.7 fake-document-content');
    const aad = { attachmentId: 'att-100', userId: 'user-1' };

    const container = await mvault.encryptFileBytes(dek, 2, aad, plainPdf);
    expect(String.fromCharCode(...container.slice(0, 4))).toBe('MVLT');
    expect(container[4]).toBe(0x01);
    expect(container[5]).toBe(0x01);

    const decoded = await mvault.decryptFileBytes(dek, aad, container);
    expect(decoded.keyVersion).toBe(2);
    expect(Array.from(decoded.plaintext)).toEqual(Array.from(plainPdf));

    // Cross-user AAD mismatch must fail
    await expect(
      mvault.decryptFileBytes(dek, { attachmentId: 'att-100', userId: 'user-2' }, container),
    ).rejects.toThrow();

    // Tampered container byte must fail
    const tampered = new Uint8Array(container);
    /* eslint-disable no-bitwise */
    tampered[tampered.length - 1] ^= 0xff;
    /* eslint-enable no-bitwise */
    await expect(mvault.decryptFileBytes(dek, aad, tampered)).rejects.toThrow();
  });

  it('gates LocalVaultStorage with 256-bit SQLCipher key and clears memory on close', async () => {
    const storage = new LocalVaultStorage();
    await expect(storage.open(new Uint8Array(16))).rejects.toThrow('256 bits');

    await storage.open(dbKey);
    const aad = { recordId: 'v-1', fieldName: 'payload', schemaVersion: 1, purpose: 'card' };
    const env = await fieldCrypto.encryptJson(dek, 1, aad, { lastFour: '4242' });

    await storage.upsertVaultItem({
      vaultItemId: 'v-1',
      itemType: 'Card',
      category: 'CreditCard',
      displayName: 'Travel Card',
      envelope: env,
      lastFour: '4242',
      updatedAtUtc: new Date().toISOString(),
    });

    expect(await storage.getVaultItem('v-1')).not.toBeNull();
    await storage.close();
    await expect(storage.getVaultItem('v-1')).rejects.toThrow('closed');
  });
});
