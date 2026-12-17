import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

import { base64ToBytes, bytesToBase64 } from '../encryption/base64';
import {
  VaultKeyRecord,
  VaultKeyStore,
  VaultKeyStoreError,
} from './VaultKeyStore';

const ACTIVE_KEY_VERSION = 1;
const KEY_LENGTH_BYTES = 32;
const KEY_PREFIX = 'myvault.dek.v';

function keyStorageName(version: number): string {
  return `${KEY_PREFIX}${version}`;
}

export class SecureStoreVaultKeyStore implements VaultKeyStore {
  private readonly keyCache = new Map<number, Uint8Array>();

  async getOrCreateActiveKey(): Promise<VaultKeyRecord> {
    const cached = this.keyCache.get(ACTIVE_KEY_VERSION);
    if (cached) {
      return { keyVersion: ACTIVE_KEY_VERSION, key: cached };
    }

    try {
      const existing = await this.getKeyByVersion(ACTIVE_KEY_VERSION);
      if (existing) {
        return { keyVersion: ACTIVE_KEY_VERSION, key: existing };
      }

      const freshKey = await Crypto.getRandomBytesAsync(KEY_LENGTH_BYTES);
      if (freshKey.length !== KEY_LENGTH_BYTES) {
        throw new VaultKeyStoreError('Generated key has invalid length');
      }

      await SecureStore.setItemAsync(
        keyStorageName(ACTIVE_KEY_VERSION),
        bytesToBase64(freshKey),
        {
          keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
        }
      );

      this.keyCache.set(ACTIVE_KEY_VERSION, freshKey);
      return { keyVersion: ACTIVE_KEY_VERSION, key: freshKey };
    } catch (error) {
      if (error instanceof VaultKeyStoreError) {
        throw error;
      }
      throw new VaultKeyStoreError(
        'Failed to access secure key storage; refusing plaintext fallback'
      );
    }
  }

  async getKeyByVersion(version: number): Promise<Uint8Array | null> {
    const cached = this.keyCache.get(version);
    if (cached) {
      return cached;
    }

    try {
      const encoded = await SecureStore.getItemAsync(keyStorageName(version), {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
      if (!encoded) {
        return null;
      }

      const decoded = base64ToBytes(encoded);
      if (decoded.length !== KEY_LENGTH_BYTES) {
        throw new VaultKeyStoreError('Stored key material has invalid length');
      }

      this.keyCache.set(version, decoded);
      return decoded;
    } catch (error) {
      if (error instanceof VaultKeyStoreError) {
        throw error;
      }
      throw new VaultKeyStoreError('Failed to retrieve encryption key');
    }
  }

  async clearAllKeys(): Promise<void> {
    this.keyCache.clear();
    await SecureStore.deleteItemAsync(keyStorageName(ACTIVE_KEY_VERSION));
  }
}
