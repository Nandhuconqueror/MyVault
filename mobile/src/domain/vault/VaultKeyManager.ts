import { IRandomBytesGenerator, ISecureKeyStore, VaultLockState } from './types';

const DEK_KEY = 'myvault.dek.v1';
const SQLCIPHER_KEY = 'myvault.sqlcipher.v1';
const PASSCODE_SALT_KEY = 'myvault.passcode.salt.v1';
const PASSCODE_HASH_KEY = 'myvault.passcode.hash.v1';

const KEY_BYTES = 32; // 256-bit
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 30_000;

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex: string): Uint8Array {
  if (hex.length % 2 !== 0) {
    throw new Error('Invalid hex key material.');
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }
  /* eslint-disable no-bitwise */
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  /* eslint-enable no-bitwise */
  return diff === 0;
}

/**
 * Simple iterative SHA-like mixing fallback for passcode verification in pure TS
 * when a dedicated native Argon2/PBKDF2 module is injected or mocked.
 */
export type PasscodeKdf = (passcode: string, saltHex: string) => Promise<string>;

export class VaultKeyManager {
  private dekInMemory: Uint8Array | null = null;
  private sqlCipherKeyInMemory: Uint8Array | null = null;
  private failedAttempts = 0;
  private lockedUntilMs = 0;

  constructor(
    private readonly secureStore: ISecureKeyStore,
    private readonly rng: IRandomBytesGenerator,
    private readonly kdf: PasscodeKdf,
    private readonly nowMs: () => number = () => Date.now(),
  ) {}

  async getState(): Promise<VaultLockState> {
    if (this.dekInMemory !== null) {
      return 'unlocked';
    }
    const existingDek = await this.secureStore.getSecret(DEK_KEY);
    return existingDek ? 'locked' : 'uninitialized';
  }

  async initializeVault(passcode?: string): Promise<void> {
    const dek = this.rng.generateBytes(KEY_BYTES);
    const dbKey = this.rng.generateBytes(KEY_BYTES);

    if (dek.length !== KEY_BYTES || dbKey.length !== KEY_BYTES) {
      throw new Error('Generated key length must be 32 bytes (256 bits).');
    }

    await this.secureStore.setSecret(DEK_KEY, toHex(dek), 'biometric_or_passcode');
    await this.secureStore.setSecret(SQLCIPHER_KEY, toHex(dbKey), 'when_unlocked');

    if (passcode) {
      const saltHex = toHex(this.rng.generateBytes(16));
      const hashHex = await this.kdf(passcode, saltHex);
      await this.secureStore.setSecret(PASSCODE_SALT_KEY, saltHex, 'when_unlocked');
      await this.secureStore.setSecret(PASSCODE_HASH_KEY, hashHex, 'when_unlocked');
    }

    this.dekInMemory = dek;
    this.sqlCipherKeyInMemory = dbKey;
    this.failedAttempts = 0;
    this.lockedUntilMs = 0;
  }

  async unlockWithBiometrics(): Promise<boolean> {
    this.ensureNotRateLimited();
    const dekHex = await this.secureStore.getSecret(DEK_KEY, 'Unlock MyVault');
    const dbHex = await this.secureStore.getSecret(SQLCIPHER_KEY);
    if (!dekHex || !dbHex) {
      return false;
    }
    this.dekInMemory = fromHex(dekHex);
    this.sqlCipherKeyInMemory = fromHex(dbHex);
    this.failedAttempts = 0;
    return true;
  }

  async unlockWithPasscode(passcode: string): Promise<boolean> {
    this.ensureNotRateLimited();

    const saltHex = await this.secureStore.getSecret(PASSCODE_SALT_KEY);
    const expectedHash = await this.secureStore.getSecret(PASSCODE_HASH_KEY);
    if (!saltHex || !expectedHash) {
      throw new Error('Vault passcode is not configured.');
    }

    const actualHash = await this.kdf(passcode, saltHex);
    if (!constantTimeEqual(actualHash, expectedHash)) {
      this.failedAttempts += 1;
      if (this.failedAttempts >= MAX_FAILED_ATTEMPTS) {
        this.lockedUntilMs = this.nowMs() + LOCKOUT_MS;
      }
      return false;
    }

    const dekHex = await this.secureStore.getSecret(DEK_KEY);
    const dbHex = await this.secureStore.getSecret(SQLCIPHER_KEY);
    if (!dekHex || !dbHex) {
      return false;
    }

    this.dekInMemory = fromHex(dekHex);
    this.sqlCipherKeyInMemory = fromHex(dbHex);
    this.failedAttempts = 0;
    this.lockedUntilMs = 0;
    return true;
  }

  getActiveDek(): Uint8Array {
    if (!this.dekInMemory) {
      throw new Error('Vault is locked.');
    }
    return new Uint8Array(this.dekInMemory);
  }

  getActiveSqlCipherKey(): Uint8Array {
    if (!this.sqlCipherKeyInMemory) {
      throw new Error('Vault is locked.');
    }
    return new Uint8Array(this.sqlCipherKeyInMemory);
  }

  lock(): void {
    if (this.dekInMemory) {
      this.dekInMemory.fill(0);
      this.dekInMemory = null;
    }
    if (this.sqlCipherKeyInMemory) {
      this.sqlCipherKeyInMemory.fill(0);
      this.sqlCipherKeyInMemory = null;
    }
  }

  async wipeLocalKeys(): Promise<void> {
    this.lock();
    await this.secureStore.deleteSecret(DEK_KEY);
    await this.secureStore.deleteSecret(SQLCIPHER_KEY);
    await this.secureStore.deleteSecret(PASSCODE_SALT_KEY);
    await this.secureStore.deleteSecret(PASSCODE_HASH_KEY);
  }

  private ensureNotRateLimited(): void {
    const now = this.nowMs();
    if (this.lockedUntilMs > now) {
      const remainingSec = Math.ceil((this.lockedUntilMs - now) / 1000);
      throw new Error(`Too many failed attempts. Try again in ${remainingSec}s.`);
    }
  }
}
