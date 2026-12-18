export interface AuthTokens {
  accessToken: string;
  refreshToken?: string;
  idToken?: string;
  expiresAtUtc: number;
}

export interface UserProfile {
  userId: string;
  email: string;
  displayName?: string | null;
  preferredTimeZone: string;
  preferredLocale: string;
}

export type DevicePlatform = 'iOS' | 'Android';

export interface DeviceInfo {
  deviceId: string;
  deviceName: string;
  platform: DevicePlatform;
  pushEnabled: boolean;
  lastSeenAt?: string | null;
  revokedAt?: string | null;
}

export interface IOidcAuthClient {
  signInWithPkce(): Promise<AuthTokens>;
  refreshTokens(refreshToken: string): Promise<AuthTokens>;
  revokeToken?(token: string): Promise<void>;
}

export interface IAuthApiClient {
  getMe(accessToken: string, deviceId?: string): Promise<UserProfile>;
  registerDevice(
    accessToken: string,
    device: { deviceId: string; deviceName: string; platform: DevicePlatform; pushEnabled: boolean },
  ): Promise<DeviceInfo>;
  listDevices(accessToken: string, deviceId: string): Promise<DeviceInfo[]>;
  revokeDevice(accessToken: string, currentDeviceId: string, targetDeviceId: string): Promise<void>;
}
