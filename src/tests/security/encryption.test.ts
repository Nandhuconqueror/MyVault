import { randomBytes } from 'node:crypto';

import { SqliteCardRepository } from '@/src/features/cards/infrastructure/repositories/SqliteCardRepository';
import { runMigrations } from '@/src/infrastructure/database/migrations';
import { AesGcmEncryptionService } from '@/src/infrastructure/security/encryption/AesGcmEncryptionService';
import { EncryptionError } from '@/src/infrastructure/security/encryption/EncryptionService';

import { InMemoryVaultKeyStore } from '../helpers/InMemoryVaultKeyStore';
import { NodeSqliteTestClient } from '../helpers/NodeSqliteTestClient';

const nodeRandomBytes = async (count: number): Promise<Uint8Array> =>
  new Uint8Array(randomBytes(count));

describe('At-rest encryption security gate', () => {
  let db: NodeSqliteTestClient;
  let keyStore: InMemoryVaultKeyStore;
  let encryption: AesGcmEncryptionService;

  beforeEach(async () => {
    db = new NodeSqliteTestClient();
    await runMigrations(db);
    keyStore = new InMemoryVaultKeyStore();
    encryption = new AesGcmEncryptionService(keyStore, nodeRandomBytes);
  });

  afterEach(() => {
    db.close();
  });

  it('generates unique nonces when encrypting identical plaintext multiple times', async () => {
    const first = await encryption.encryptString('sensitive-card-data');
    const second = await encryption.encryptString('sensitive-card-data');

    expect(first.nonce).not.toBe(second.nonce);
    expect(first.ciphertext).not.toBe(second.ciphertext);
    expect(await encryption.decryptString(first)).toBe('sensitive-card-data');
    expect(await encryption.decryptString(second)).toBe('sensitive-card-data');
  });

  it('fails authentication if ciphertext, nonce, or authTag is tampered', async () => {
    const payload = await encryption.encryptString('secret-payload');

    const tamperedCiphertext = {
      ...payload,
      ciphertext:
        payload.ciphertext.slice(0, -2) +
        (payload.ciphertext.endsWith('AA') ? 'BB' : 'AA'),
    };
    await expect(encryption.decryptString(tamperedCiphertext)).rejects.toThrow(
      EncryptionError
    );

    const tamperedTag = {
      ...payload,
      authTag:
        payload.authTag.slice(0, -2) +
        (payload.authTag.endsWith('AA') ? 'BB' : 'AA'),
    };
    await expect(encryption.decryptString(tamperedTag)).rejects.toThrow(
      EncryptionError
    );

    const tamperedNonce = {
      ...payload,
      nonce:
        payload.nonce.slice(0, -2) +
        (payload.nonce.endsWith('AA') ? 'BB' : 'AA'),
    };
    await expect(encryption.decryptString(tamperedNonce)).rejects.toThrow(
      EncryptionError
    );
  });

  it('fails closed when key storage is unavailable or key is missing', async () => {
    const repo = new SqliteCardRepository(db, encryption);
    const created = await repo.create({
      cardName: 'Platinum Card',
      bankName: 'Secure Bank',
      cardType: 'credit',
      lastFourDigits: '4321',
    });

    keyStore.simulateFailure = true;

    await expect(
      repo.create({
        cardName: 'Should Fail',
        cardType: 'debit',
      })
    ).rejects.toThrow();

    await expect(repo.getById(created.id)).rejects.toThrow();

    keyStore.simulateFailure = false;
    await keyStore.clearAllKeys();
    await expect(repo.getById(created.id)).rejects.toThrow(EncryptionError);
  });

  it('stores zero sensitive card fields in plaintext in SQLite', async () => {
    const repo = new SqliteCardRepository(db, encryption);
    await repo.create({
      cardName: 'UniqueCobaltNickname',
      bankName: 'UniqueBankName',
      cardType: 'credit',
      network: 'Mastercard',
      lastFourDigits: '9876',
      expiryMonth: 11,
      expiryYear: 2029,
      billingDay: 7,
      dueDay: 24,
      notes: 'UniquePrivateCardNote',
    });

    const rawRows = await db.getAllAsync<Record<string, unknown>>(
      'SELECT * FROM cards;'
    );
    expect(rawRows).toHaveLength(1);

    const serializedDbRow = JSON.stringify(rawRows[0]);
    expect(serializedDbRow).not.toContain('UniqueCobaltNickname');
    expect(serializedDbRow).not.toContain('UniqueBankName');
    expect(serializedDbRow).not.toContain('Mastercard');
    expect(serializedDbRow).not.toContain('9876');
    expect(serializedDbRow).not.toContain('UniquePrivateCardNote');
    expect(rawRows[0].encryptionVersion).toBe(1);
    expect(rawRows[0].keyVersion).toBe(1);
  });
});
