import { DeviceInfo, DevicePlatform, IAuthApiClient, UserProfile } from '../../domain/auth/types';

export class ApiAuthClient implements IAuthApiClient {
  constructor(private readonly baseUrl: string) {}

  async getMe(accessToken: string, deviceId?: string): Promise<UserProfile> {
    const res = await fetch(`${this.baseUrl}/me`, {
      method: 'GET',
      headers: this.headers(accessToken, deviceId),
    });
    if (!res.ok) {
      throw new Error(`GET /me failed (${res.status})`);
    }
    return res.json();
  }

  async registerDevice(
    accessToken: string,
    device: { deviceId: string; deviceName: string; platform: DevicePlatform; pushEnabled: boolean },
  ): Promise<DeviceInfo> {
    const res = await fetch(`${this.baseUrl}/devices`, {
      method: 'POST',
      headers: this.headers(accessToken, device.deviceId),
      body: JSON.stringify(device),
    });
    if (!res.ok) {
      throw new Error(`POST /devices failed (${res.status})`);
    }
    return res.json();
  }

  async listDevices(accessToken: string, deviceId: string): Promise<DeviceInfo[]> {
    const res = await fetch(`${this.baseUrl}/devices`, {
      method: 'GET',
      headers: this.headers(accessToken, deviceId),
    });
    if (!res.ok) {
      throw new Error(`GET /devices failed (${res.status})`);
    }
    return res.json();
  }

  async revokeDevice(
    accessToken: string,
    currentDeviceId: string,
    targetDeviceId: string,
  ): Promise<void> {
    const res = await fetch(`${this.baseUrl}/devices/${encodeURIComponent(targetDeviceId)}`, {
      method: 'DELETE',
      headers: this.headers(accessToken, currentDeviceId),
    });
    if (!res.ok) {
      throw new Error(`DELETE /devices failed (${res.status})`);
    }
  }

  private headers(accessToken: string, deviceId?: string): Record<string, string> {
    const h: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    };
    if (deviceId) {
      h['X-Device-Id'] = deviceId;
    }
    return h;
  }
}
