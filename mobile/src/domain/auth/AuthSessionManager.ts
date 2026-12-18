import {
  AuthTokens,
  DeviceInfo,
  DevicePlatform,
  IAuthApiClient,
  IOidcAuthClient,
  UserProfile,
} from './types';
import { ISecureKeyStore } from '../vault/types';
import { VaultKeyManager } from '../vault/VaultKeyManager';

const TOKENS_KEY = 'myvault.auth.tokens.v1';
const DEVICE_ID_KEY = 'myvault.auth.deviceId.v1';

export class AuthSessionManager {
  constructor(
    private readonly oidc: IOidcAuthClient,
    private readonly api: IAuthApiClient,
    private readonly secureStore: ISecureKeyStore,
    private readonly vaultKeys: VaultKeyManager,
    private readonly generateUuid: () => string,
    private readonly nowMs: () => number = () => Date.now(),
  ) {}

  async signInAndRegisterDevice(
    deviceName: string,
    platform: DevicePlatform,
  ): Promise<{ profile: UserProfile; device: DeviceInfo }> {
    const tokens = await this.oidc.signInWithPkce();
    await this.secureStore.setSecret(TOKENS_KEY, JSON.stringify(tokens), 'when_unlocked');

    let deviceId = await this.secureStore.getSecret(DEVICE_ID_KEY);
    if (!deviceId) {
      deviceId = this.generateUuid();
      await this.secureStore.setSecret(DEVICE_ID_KEY, deviceId, 'when_unlocked');
    }

    const profile = await this.api.getMe(tokens.accessToken, deviceId);
    const device = await this.api.registerDevice(tokens.accessToken, {
      deviceId,
      deviceName,
      platform,
      pushEnabled: false,
    });

    return { profile, device };
  }

  async getValidAccessToken(): Promise<string | null> {
    const raw = await this.secureStore.getSecret(TOKENS_KEY);
    if (!raw) {
      return null;
    }

    const tokens: AuthTokens = JSON.parse(raw);
    const bufferMs = 60_000; // refresh 1 min before expiry
    if (tokens.expiresAtUtc - bufferMs > this.nowMs()) {
      return tokens.accessToken;
    }

    if (!tokens.refreshToken) {
      return null;
    }

    const rotated = await this.oidc.refreshTokens(tokens.refreshToken);
    await this.secureStore.setSecret(TOKENS_KEY, JSON.stringify(rotated), 'when_unlocked');
    return rotated.accessToken;
  }

  async getDeviceId(): Promise<string | null> {
    return this.secureStore.getSecret(DEVICE_ID_KEY);
  }

  async signOut(): Promise<void> {
    const raw = await this.secureStore.getSecret(TOKENS_KEY);
    if (raw && this.oidc.revokeToken) {
      const tokens: AuthTokens = JSON.parse(raw);
      if (tokens.refreshToken) {
        await this.oidc.revokeToken(tokens.refreshToken).catch(() => {});
      }
    }

    await this.secureStore.deleteSecret(TOKENS_KEY);
    this.vaultKeys.lock();
  }
}
