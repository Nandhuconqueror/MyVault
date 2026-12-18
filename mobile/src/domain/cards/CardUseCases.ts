import { FieldCryptoService } from '../crypto/FieldCryptoService';
import { assertNoProhibitedFields } from '../crypto/prohibitedFields';
import { EncryptedEnvelope } from '../crypto/types';
import { VaultKeyManager } from '../vault/VaultKeyManager';
import { LocalVaultItemRow, LocalVaultStorage } from '../../infrastructure/storage/LocalVaultDatabase';
import {
  CardInput,
  CardSecretPayload,
  CardSummary,
  CardType,
  CardNetwork,
  formatExpiry,
  formatMaskedLastFour,
  validateCardInput,
} from './CardModels';

export interface IVaultItemsSyncClient {
  createItem(input: {
    vaultItemId: string;
    itemType: 'Card' | 'IdentityDocument' | 'Other';
    category: string;
    displayName: string;
    envelope: EncryptedEnvelope;
    maskedIdentifier?: string;
    lastFour?: string;
    expiryDate?: string;
  }): Promise<void>;
  updateItem(
    vaultItemId: string,
    input: {
      category: string;
      displayName: string;
      envelope: EncryptedEnvelope;
      maskedIdentifier?: string;
      lastFour?: string;
      expiryDate?: string;
    },
  ): Promise<void>;
  archiveItem(vaultItemId: string): Promise<void>;
  deleteItem(vaultItemId: string): Promise<void>;
}

interface StoredCardMetadata {
  cardType: CardType;
  issuer: string;
  network: CardNetwork;
  expiryMonth: number;
  expiryYear: number;
}

export class CardUseCases {
  private readonly itemsIndex = new Map<string, StoredCardMetadata>();

  constructor(
    private readonly vaultKeys: VaultKeyManager,
    private readonly fieldCrypto: FieldCryptoService,
    private readonly localDb: LocalVaultStorage,
    private readonly generateUuid: () => string,
    private readonly syncClient?: IVaultItemsSyncClient,
  ) {}

  async addCard(input: CardInput, keyVersion = 1): Promise<CardSummary> {
    assertNoProhibitedFields(input);
    validateCardInput(input);

    const dek = this.vaultKeys.getActiveDek();
    const vaultItemId = this.generateUuid();
    const category = input.cardType === 'Credit' ? 'CreditCard' : 'DebitCard';
    const maskedNumber = formatMaskedLastFour(input.lastFour);
    const expiryDate = `${input.expiryYear}-${String(input.expiryMonth).padStart(2, '0')}-01`;

    const secretPayload: CardSecretPayload & StoredCardMetadata = {
      cardType: input.cardType,
      issuer: input.issuer.trim(),
      network: input.network,
      expiryMonth: input.expiryMonth,
      expiryYear: input.expiryYear,
      cardholderName: input.cardholderName?.trim() || undefined,
      cardNumber: input.cardNumber?.replace(/[\s-]/g, '') || undefined,
      notes: input.notes?.trim() || undefined,
    };

    const envelope = await this.fieldCrypto.encryptJson(
      dek,
      keyVersion,
      { recordId: vaultItemId, fieldName: 'payload', schemaVersion: 1, purpose: 'card' },
      secretPayload,
    );

    const nowIso = new Date().toISOString();
    const row: LocalVaultItemRow = {
      vaultItemId,
      itemType: 'Card',
      category,
      displayName: input.nickname.trim(),
      envelope,
      maskedIdentifier: maskedNumber,
      lastFour: input.lastFour.replace(/\D/g, '').slice(-4),
      expiryDate,
      updatedAtUtc: nowIso,
      archivedAtUtc: null,
      deletedAtUtc: null,
    };

    await this.localDb.upsertVaultItem(row);
    this.itemsIndex.set(vaultItemId, {
      cardType: input.cardType,
      issuer: input.issuer.trim(),
      network: input.network,
      expiryMonth: input.expiryMonth,
      expiryYear: input.expiryYear,
    });

    if (this.syncClient) {
      await this.syncClient.createItem({
        vaultItemId,
        itemType: 'Card',
        category,
        displayName: input.nickname.trim(),
        envelope,
        maskedIdentifier: maskedNumber,
        lastFour: row.lastFour ?? undefined,
        expiryDate,
      });
    }

    return {
      vaultItemId,
      cardType: input.cardType,
      nickname: input.nickname.trim(),
      issuer: input.issuer.trim(),
      network: input.network,
      maskedNumber,
      lastFour: row.lastFour!,
      expiryDisplay: formatExpiry(input.expiryMonth, input.expiryYear),
      archivedAt: null,
      updatedAt: nowIso,
    };
  }

  async revealCardSecrets(vaultItemId: string): Promise<CardSecretPayload & StoredCardMetadata> {
    const row = await this.localDb.getVaultItem(vaultItemId);
    if (!row || row.deletedAtUtc) {
      throw new Error('Card not found.');
    }
    const dek = this.vaultKeys.getActiveDek();
    return this.fieldCrypto.decryptJson<CardSecretPayload & StoredCardMetadata>(
      dek,
      { recordId: vaultItemId, fieldName: 'payload', schemaVersion: row.envelope.schemaVersion, purpose: 'card' },
      row.envelope,
    );
  }

  async updateCard(vaultItemId: string, input: CardInput, keyVersion = 1): Promise<CardSummary> {
    assertNoProhibitedFields(input);
    validateCardInput(input);

    const existing = await this.localDb.getVaultItem(vaultItemId);
    if (!existing || existing.deletedAtUtc) {
      throw new Error('Card not found.');
    }

    const dek = this.vaultKeys.getActiveDek();
    const category = input.cardType === 'Credit' ? 'CreditCard' : 'DebitCard';
    const maskedNumber = formatMaskedLastFour(input.lastFour);
    const expiryDate = `${input.expiryYear}-${String(input.expiryMonth).padStart(2, '0')}-01`;

    const secretPayload: CardSecretPayload & StoredCardMetadata = {
      cardType: input.cardType,
      issuer: input.issuer.trim(),
      network: input.network,
      expiryMonth: input.expiryMonth,
      expiryYear: input.expiryYear,
      cardholderName: input.cardholderName?.trim() || undefined,
      cardNumber: input.cardNumber?.replace(/[\s-]/g, '') || undefined,
      notes: input.notes?.trim() || undefined,
    };

    const envelope = await this.fieldCrypto.encryptJson(
      dek,
      keyVersion,
      { recordId: vaultItemId, fieldName: 'payload', schemaVersion: 1, purpose: 'card' },
      secretPayload,
    );

    const nowIso = new Date().toISOString();
    const updatedRow: LocalVaultItemRow = {
      ...existing,
      category,
      displayName: input.nickname.trim(),
      envelope,
      maskedIdentifier: maskedNumber,
      lastFour: input.lastFour.replace(/\D/g, '').slice(-4),
      expiryDate,
      updatedAtUtc: nowIso,
    };

    await this.localDb.upsertVaultItem(updatedRow);
    this.itemsIndex.set(vaultItemId, {
      cardType: input.cardType,
      issuer: input.issuer.trim(),
      network: input.network,
      expiryMonth: input.expiryMonth,
      expiryYear: input.expiryYear,
    });

    if (this.syncClient) {
      await this.syncClient.updateItem(vaultItemId, {
        category,
        displayName: input.nickname.trim(),
        envelope,
        maskedIdentifier: maskedNumber,
        lastFour: updatedRow.lastFour ?? undefined,
        expiryDate,
      });
    }

    return {
      vaultItemId,
      cardType: input.cardType,
      nickname: input.nickname.trim(),
      issuer: input.issuer.trim(),
      network: input.network,
      maskedNumber,
      lastFour: updatedRow.lastFour!,
      expiryDisplay: formatExpiry(input.expiryMonth, input.expiryYear),
      archivedAt: updatedRow.archivedAtUtc,
      updatedAt: nowIso,
    };
  }

  async archiveCard(vaultItemId: string): Promise<void> {
    const existing = await this.localDb.getVaultItem(vaultItemId);
    if (!existing || existing.deletedAtUtc) {
      throw new Error('Card not found.');
    }
    const nowIso = new Date().toISOString();
    await this.localDb.upsertVaultItem({
      ...existing,
      archivedAtUtc: nowIso,
      updatedAtUtc: nowIso,
    });
    if (this.syncClient) {
      await this.syncClient.archiveItem(vaultItemId);
    }
  }

  async deleteCard(vaultItemId: string): Promise<void> {
    const existing = await this.localDb.getVaultItem(vaultItemId);
    if (!existing) {
      return;
    }
    const nowIso = new Date().toISOString();
    await this.localDb.upsertVaultItem({
      ...existing,
      deletedAtUtc: nowIso,
      updatedAtUtc: nowIso,
    });
    if (this.syncClient) {
      await this.syncClient.deleteItem(vaultItemId);
    }
  }
}
