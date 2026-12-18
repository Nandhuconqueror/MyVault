import { CardInput } from '../src/domain/cards/CardModels';
import { CardUseCases, IVaultItemsSyncClient } from '../src/domain/cards/CardUseCases';
import { FieldCryptoService } from '../src/domain/crypto/FieldCryptoService';
import { IRandomBytesGenerator, ISecureKeyStore } from '../src/domain/vault/types';
import { VaultKeyManager } from '../src/domain/vault/VaultKeyManager';
import { SubtleAesGcmAdapter } from '../src/infrastructure/crypto/SubtleAesGcmAdapter';
import { LocalVaultStorage } from '../src/infrastructure/storage/LocalVaultDatabase';

class MemoryStore implements ISecureKeyStore {
  private m = new Map<string, string>();
  async setSecret(k: string, v: string) {
    this.m.set(k, v);
  }
  async getSecret(k: string) {
    return this.m.get(k) ?? null;
  }
  async deleteSecret(k: string) {
    this.m.delete(k);
  }
}

class SeqRng implements IRandomBytesGenerator {
  private seed = 1;
  generateBytes(length: number): Uint8Array {
    const out = new Uint8Array(length);
    for (let i = 0; i < length; i++) {
      out[i] = (this.seed + i) % 256;
    }
    this.seed += 19;
    return out;
  }
}

describe('CardUseCases', () => {
  async function setup() {
    const store = new MemoryStore();
    const vaultKeys = new VaultKeyManager(store, new SeqRng(), async (p, s) => `${p}:${s}`);
    await vaultKeys.initializeVault('123456');

    const localDb = new LocalVaultStorage();
    await localDb.open(vaultKeys.getActiveSqlCipherKey());

    const synced: string[] = [];
    const syncClient: IVaultItemsSyncClient = {
      createItem: async item => {
        synced.push(`create:${item.vaultItemId}`);
      },
      updateItem: async id => {
        synced.push(`update:${id}`);
      },
      archiveItem: async id => {
        synced.push(`archive:${id}`);
      },
      deleteItem: async id => {
        synced.push(`delete:${id}`);
      },
    };

    let idSeq = 1;
    const cards = new CardUseCases(
      vaultKeys,
      new FieldCryptoService(new SubtleAesGcmAdapter()),
      localDb,
      () => `card-${idSeq++}`,
      syncClient,
    );

    return { cards, localDb, synced };
  }

  it('performs full card CRUD (add, reveal, update, archive, delete) with encryption', async () => {
    const { cards, localDb, synced } = await setup();

    const summary = await cards.addCard({
      cardType: 'Credit',
      nickname: 'Travel Rewards',
      issuer: 'HDFC',
      network: 'Visa',
      lastFour: '4242',
      expiryMonth: 8,
      expiryYear: 2028,
      cardholderName: 'Nandha Kumar',
      cardNumber: '4111 1111 1111 4242',
      notes: 'Lounge access',
    });

    expect(summary.maskedNumber).toBe('•••• 4242');
    expect(summary.expiryDisplay).toBe('08/28');

    // Local cache must not contain plaintext card number
    const stored = await localDb.getVaultItem(summary.vaultItemId);
    expect(stored?.envelope.ciphertextBase64).not.toContain('4111111111114242');

    // Reveal decrypts secrets
    const revealed = await cards.revealCardSecrets(summary.vaultItemId);
    expect(revealed.cardNumber).toBe('4111111111114242');
    expect(revealed.notes).toBe('Lounge access');

    // Update
    const updated = await cards.updateCard(summary.vaultItemId, {
      cardType: 'Credit',
      nickname: 'Travel Rewards Plus',
      issuer: 'HDFC',
      network: 'Visa',
      lastFour: '4242',
      expiryMonth: 9,
      expiryYear: 2029,
    });
    expect(updated.nickname).toBe('Travel Rewards Plus');
    expect(updated.expiryDisplay).toBe('09/29');

    // Archive & Delete
    await cards.archiveCard(summary.vaultItemId);
    expect((await localDb.getVaultItem(summary.vaultItemId))?.archivedAtUtc).toBeTruthy();

    await cards.deleteCard(summary.vaultItemId);
    expect((await localDb.getVaultItem(summary.vaultItemId))?.deletedAtUtc).toBeTruthy();

    expect(synced).toEqual([
      'create:card-1',
      'update:card-1',
      'archive:card-1',
      'delete:card-1',
    ]);
  });

  it('rejects prohibited fields (cvv, atmPin, otp) and mismatched lastFour', async () => {
    const { cards } = await setup();

    const badWithCvv = {
      cardType: 'Debit',
      nickname: 'Salary',
      issuer: 'SBI',
      network: 'RuPay',
      lastFour: '9999',
      expiryMonth: 1,
      expiryYear: 2027,
      cvv: '123',
    } as unknown as CardInput;

    await expect(cards.addCard(badWithCvv)).rejects.toThrow('Prohibited security field');

    await expect(
      cards.addCard({
        cardType: 'Debit',
        nickname: 'Salary',
        issuer: 'SBI',
        network: 'RuPay',
        lastFour: '9999',
        expiryMonth: 1,
        expiryYear: 2027,
        cardNumber: '4111111111111234',
      }),
    ).rejects.toThrow('Last four digits must match');
  });
});
