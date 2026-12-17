export interface VaultKeyRecord {
  keyVersion: number;
  key: Uint8Array;
}

export class VaultKeyStoreError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'VaultKeyStoreError';
  }
}

export interface VaultKeyStore {
  getOrCreateActiveKey(): Promise<VaultKeyRecord>;
  getKeyByVersion(version: number): Promise<Uint8Array | null>;
  clearAllKeys(): Promise<void>;
}
