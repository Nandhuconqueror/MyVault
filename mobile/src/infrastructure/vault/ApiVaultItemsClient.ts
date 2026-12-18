import { IVaultItemsSyncClient } from '../../domain/cards/CardUseCases';
import { EncryptedEnvelope } from '../../domain/crypto/types';

export class ApiVaultItemsClient implements IVaultItemsSyncClient {
  constructor(
    private readonly baseUrl: string,
    private readonly getAccessToken: () => Promise<string | null>,
    private readonly getDeviceId: () => Promise<string | null>,
  ) {}

  async createItem(input: {
    vaultItemId: string;
    itemType: 'Card' | 'IdentityDocument' | 'Other';
    category: string;
    displayName: string;
    envelope: EncryptedEnvelope;
    maskedIdentifier?: string;
    lastFour?: string;
    expiryDate?: string;
  }): Promise<void> {
    const res = await fetch(`${this.baseUrl}/vault/items`, {
      method: 'POST',
      headers: await this.authHeaders(),
      body: JSON.stringify({
        vaultItemId: input.vaultItemId,
        itemType: input.itemType,
        category: input.category,
        displayName: input.displayName,
        encryptedPayloadBase64: input.envelope.ciphertextBase64,
        nonceBase64: input.envelope.nonceBase64,
        authTagBase64: input.envelope.authTagBase64,
        algorithm: input.envelope.algorithm,
        keyVersion: input.envelope.keyVersion,
        schemaVersion: input.envelope.schemaVersion,
        maskedIdentifier: input.maskedIdentifier ?? null,
        lastFour: input.lastFour ?? null,
        expiryDate: input.expiryDate ?? null,
      }),
    });
    if (!res.ok) {
      throw new Error(`Create vault item failed (${res.status})`);
    }
  }

  async updateItem(
    vaultItemId: string,
    input: {
      category: string;
      displayName: string;
      envelope: EncryptedEnvelope;
      maskedIdentifier?: string;
      lastFour?: string;
      expiryDate?: string;
    },
  ): Promise<void> {
    const res = await fetch(`${this.baseUrl}/vault/items/${encodeURIComponent(vaultItemId)}`, {
      method: 'PUT',
      headers: await this.authHeaders(),
      body: JSON.stringify({
        category: input.category,
        displayName: input.displayName,
        encryptedPayloadBase64: input.envelope.ciphertextBase64,
        nonceBase64: input.envelope.nonceBase64,
        authTagBase64: input.envelope.authTagBase64,
        algorithm: input.envelope.algorithm,
        keyVersion: input.envelope.keyVersion,
        schemaVersion: input.envelope.schemaVersion,
        maskedIdentifier: input.maskedIdentifier ?? null,
        lastFour: input.lastFour ?? null,
        expiryDate: input.expiryDate ?? null,
      }),
    });
    if (!res.ok) {
      throw new Error(`Update vault item failed (${res.status})`);
    }
  }

  async archiveItem(vaultItemId: string): Promise<void> {
    const res = await fetch(`${this.baseUrl}/vault/items/${encodeURIComponent(vaultItemId)}/archive`, {
      method: 'POST',
      headers: await this.authHeaders(),
    });
    if (!res.ok) {
      throw new Error(`Archive vault item failed (${res.status})`);
    }
  }

  async deleteItem(vaultItemId: string): Promise<void> {
    const res = await fetch(`${this.baseUrl}/vault/items/${encodeURIComponent(vaultItemId)}`, {
      method: 'DELETE',
      headers: await this.authHeaders(),
    });
    if (!res.ok) {
      throw new Error(`Delete vault item failed (${res.status})`);
    }
  }

  private async authHeaders(): Promise<Record<string, string>> {
    const token = await this.getAccessToken();
    if (!token) {
      throw new Error('No active session.');
    }
    const deviceId = await this.getDeviceId();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };
    if (deviceId) {
      headers['X-Device-Id'] = deviceId;
    }
    return headers;
  }
}
