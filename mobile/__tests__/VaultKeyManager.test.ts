import { IRandomBytesGenerator, ISecureKeyStore, SecureAccessLevel } from '../src/domain/vault/types';
import { VaultKeyManager } from '../src/domain/vault/VaultKeyManager';

class InMemorySecureStore implements ISecureKeyStore {
  public readonly entries = new Map<string, { value: string; access: SecureAccessLevel }>();

  async setSecret(key: string, value: string, access: SecureAccessLevel): Promise<void> {
    this.entries.set(key, { value, access });
  }

  async getSecret(key: string): Promise<string | null> {
    return this.entries.get(key)?.value ?? null;
  }

  async deleteSecret(key: string): Promise<void> {
    this.entries.delete(key);
  }
}

class DeterministicRng implements IRandomBytesGenerator {
  private counter = 1;
  generateBytes(length: number): Uint8Array {
    const out = new Uint8Array(length);
    for (let i = 0; i < length; i++) {
      out[i] = (this.counter + i) % 256;
    }
    this.counter += 37;
    return out;
  }
}

const mockKdf = async (passcode: string, saltHex: string) => `${passcode}:${saltHex}`;

describe('VaultKeyManager', () => {
  it('initializes distinct 256-bit DEK and SQLCipher keys and unlocks vault', async () => {
    const store = new InMemorySecureStore();
    const manager = new VaultKeyManager(store, new DeterministicRng(), mockKdf);

    expect(await manager.getState()).toBe('uninitialized');

    await manager.initializeVault('123456');

    expect(await manager.getState()).toBe('unlocked');
    const dek = manager.getActiveDek();
    const dbKey = manager.getActiveSqlCipherKey();

    expect(dek).toHaveLength(32);
    expect(dbKey).toHaveLength(32);
    expect(Array.from(dek)).not.toEqual(Array.from(dbKey));
    expect(store.entries.get('myvault.dek.v1')?.access).toBe('biometric_or_passcode');
  });

  it('clears in-memory keys on lock and unlocks again with passcode', async () => {
    const store = new InMemorySecureStore();
    const manager = new VaultKeyManager(store, new DeterministicRng(), mockKdf);

    await manager.initializeVault('654321');
    manager.lock();

    expect(await manager.getState()).toBe('locked');
    expect(() => manager.getActiveDek()).toThrow('Vault is locked.');
    expect(() => manager.getActiveSqlCipherKey()).toThrow('Vault is locked.');

    expect(await manager.unlockWithPasscode('000000')).toBe(false);
    expect(await manager.unlockWithPasscode('654321')).toBe(true);
    expect(await manager.getState()).toBe('unlocked');
  });

  it('rate-limits after 5 failed passcode attempts', async () => {
    let now = 1_000_000;
    const store = new InMemorySecureStore();
    const manager = new VaultKeyManager(store, new DeterministicRng(), mockKdf, () => now);

    await manager.initializeVault('112233');
    manager.lock();

    for (let i = 0; i < 5; i++) {
      expect(await manager.unlockWithPasscode('999999')).toBe(false);
    }

    await expect(manager.unlockWithPasscode('112233')).rejects.toThrow('Too many failed attempts');

    now += 31_000;
    expect(await manager.unlockWithPasscode('112233')).toBe(true);
  });

  it('wipes all local keys on wipeLocalKeys', async () => {
    const store = new InMemorySecureStore();
    const manager = new VaultKeyManager(store, new DeterministicRng(), mockKdf);

    await manager.initializeVault('123456');
    await manager.wipeLocalKeys();

    expect(await manager.getState()).toBe('uninitialized');
    expect(store.entries.size).toBe(0);
  });
});
