import { base64ToBytes, bytesToBase64 } from '../../domain/crypto/FieldCryptoService';
import { IAttachmentsSyncClient } from '../../domain/documents/DocumentUseCases';

export class ApiAttachmentsClient implements IAttachmentsSyncClient {
  constructor(
    private readonly baseUrl: string,
    private readonly getAccessToken: () => Promise<string | null>,
    private readonly getDeviceId: () => Promise<string | null>,
  ) {}

  async uploadAttachment(input: {
    attachmentId: string;
    vaultItemId: string;
    contentType: string;
    mvaultContainer: Uint8Array;
  }): Promise<void> {
    const res = await fetch(`${this.baseUrl}/vault/attachments`, {
      method: 'POST',
      headers: await this.authHeaders('application/json'),
      body: JSON.stringify({
        attachmentId: input.attachmentId,
        vaultItemId: input.vaultItemId,
        contentType: input.contentType,
        encryptedFileNameBase64: null,
        encryptedContainerBase64: bytesToBase64(input.mvaultContainer),
      }),
    });
    if (!res.ok) {
      throw new Error(`Upload attachment failed (${res.status})`);
    }
  }

  async downloadAttachment(attachmentId: string): Promise<Uint8Array> {
    const res = await fetch(`${this.baseUrl}/vault/attachments/${encodeURIComponent(attachmentId)}`, {
      method: 'GET',
      headers: await this.authHeaders(),
    });
    if (!res.ok) {
      throw new Error(`Download attachment failed (${res.status})`);
    }
    const buf = await res.arrayBuffer();
    if (buf.byteLength > 0) {
      return new Uint8Array(buf);
    }
    const text = await res.text();
    return base64ToBytes(text);
  }

  async deleteAttachment(attachmentId: string): Promise<void> {
    const res = await fetch(`${this.baseUrl}/vault/attachments/${encodeURIComponent(attachmentId)}`, {
      method: 'DELETE',
      headers: await this.authHeaders(),
    });
    if (!res.ok) {
      throw new Error(`Delete attachment failed (${res.status})`);
    }
  }

  private async authHeaders(contentType?: string): Promise<Record<string, string>> {
    const token = await this.getAccessToken();
    if (!token) {
      throw new Error('No active session.');
    }
    const deviceId = await this.getDeviceId();
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
    };
    if (contentType) {
      headers['Content-Type'] = contentType;
    }
    if (deviceId) {
      headers['X-Device-Id'] = deviceId;
    }
    return headers;
  }
}
