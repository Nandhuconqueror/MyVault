import { AuthSessionManager } from '../src/domain/auth/AuthSessionManager';
import {
  AuthTokens,
  DeviceInfo,
  IAuthApiClient,
  IOidcAuthClient,
  UserProfile,
} from '../src/domain/auth/types';
import { IRandomBytesGenerator, ISecureKeyStore } from '../src/domain/vault/types';
import { VaultKeyManager } from '../src/domain/vault/VaultKeyManager';

class MemoryStore implements ISecureKeyStore {
  private map = new Map<string, string>();
  async setSecret(key: string, value: string): Promise<void> {
    this.map.set(key, value);
  }
  async getSecret(key: string): Promise<string | null> {
    return this.map.get(key) ?? null;
  }
  async deleteSecret(key: string): Promise<void> {
    this.map.delete(key);
  }
}

class StubRng implements IRandomBytesGenerator {
  generateBytes(length: number): Uint8Array {
    return new Uint8Array(length).fill(7);
  }
}

describe('AuthSessionManager', () => {
  it('signs in with PKCE, registers device, rotates expired tokens, and locks vault on signOut', async () => {
    let now = 1_000_000;
    const store = new MemoryStore();
    const vaultKeys = new VaultKeyManager(store, new StubRng(), async (p, s) => `${p}:${s}`, () => now);
    await vaultKeys.initializeVault('123456');

    const revokedTokens: string[] = [];
    const oidc: IOidcAuthClient = {
      signInWithPkce: async (): Promise<AuthTokens> => ({
        accessToken: 'access-1',
        refreshToken: 'refresh-1',
        expiresAtUtc: now + 300_000,
      }),
      refreshTokens: async (rt): Promise<AuthTokens> => ({
        accessToken: `access-rotated-from-${rt}`,
        refreshToken: 'refresh-2',
        expiresAtUtc: now + 600_000,
      }),
      revokeToken: async token => {
        revokedTokens.push(token);
      },
    };

    const api: IAuthApiClient = {
      getMe: async (): Promise<UserProfile> => ({
        userId: 'u-1',
        email: 'user@example.com',
        preferredTimeZone: 'Asia/Kolkata',
        preferredLocale: 'en-IN',
      }),
      registerDevice: async (_token, device): Promise<DeviceInfo> => ({
        ...device,
        lastSeenAt: null,
        revokedAt: null,
      }),
      listDevices: async () => [],
      revokeDevice: async () => {},
    };

    const auth = new AuthSessionManager(oidc, api, store, vaultKeys, () => 'dev-uuid-1', () => now);

    const { profile, device } = await auth.signInAndRegisterDevice('Pixel 9', 'Android');
    expect(profile.userId).toBe('u-1');
    expect(device.deviceId).toBe('dev-uuid-1');
    expect(await auth.getValidAccessToken()).toBe('access-1');

    // Advance near expiry -> should rotate
    now += 250_000;
    expect(await auth.getValidAccessToken()).toBe('access-rotated-from-refresh-1');

    await auth.signOut();
    expect(revokedTokens).toEqual(['refresh-2']);
    expect(await auth.getValidAccessToken()).toBeNull();
    expect(await vaultKeys.getState()).toBe('locked');
  });
});
