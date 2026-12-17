import { randomBytes } from 'node:crypto';

import {
  VaultKeyRecord,
  VaultKeyStore,
  VaultKeyStoreError,
} from '@/src/infrastructure/security/keychain/VaultKeyStore';

export class InMemoryVaultKeyStore implements VaultKeyStore {
  private readonly keys = new Map<number, Uint8Array>();
  public simulateFailure = false;

  async getOrCreateActiveKey(): Promise<VaultKeyRecord> {
    if (this.simulateFailure) {
      throw new VaultKeyStoreError('Simulated keystore unavailable');
    }
    const existing = this.keys.get(1);
    if (existing) {
      return { keyVersion: 1, key: existing };
    }
    const fresh = new Uint8Array(randomBytes(32));
    this.keys.set(1, fresh);
    return { keyVersion: 1, key: fresh };
  }

  async getKeyByVersion(version: number): Promise<Uint8Array | null> {
    if (this.simulateFailure) {
      throw new VaultKeyStoreError('Simulated keystore unavailable');
    }
    return this.keys.get(version) ?? null;
  }

  async clearAllKeys(): Promise<void> {
    this.keys.clear();
  }
}
