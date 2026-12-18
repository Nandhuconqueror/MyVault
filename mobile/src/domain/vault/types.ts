export type SecureAccessLevel = 'biometric_or_passcode' | 'when_unlocked';

export interface ISecureKeyStore {
  setSecret(key: string, value: string, access: SecureAccessLevel): Promise<void>;
  getSecret(key: string, promptTitle?: string): Promise<string | null>;
  deleteSecret(key: string): Promise<void>;
}

export interface IRandomBytesGenerator {
  generateBytes(length: number): Uint8Array;
}

export type VaultLockState = 'uninitialized' | 'locked' | 'unlocked';
