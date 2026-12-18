using MyVault.Domain.Entities;

namespace MyVault.Application.Vault;

public sealed record CreateVaultItemRequest(
    Guid? VaultItemId,
    VaultItemType ItemType,
    string Category,
    string? DisplayName,
    string EncryptedPayloadBase64,
    string NonceBase64,
    string? AuthTagBase64,
    string Algorithm,
    int KeyVersion,
    int SchemaVersion,
    string? MaskedIdentifier,
    string? LastFour,
    DateOnly? ExpiryDate);

public sealed record UpdateVaultItemRequest(
    string Category,
    string? DisplayName,
    string EncryptedPayloadBase64,
    string NonceBase64,
    string? AuthTagBase64,
    string Algorithm,
    int KeyVersion,
    int SchemaVersion,
    string? MaskedIdentifier,
    string? LastFour,
    DateOnly? ExpiryDate);

public sealed record VaultItemResponse(
    Guid VaultItemId,
    string ItemType,
    string Category,
    string? DisplayName,
    string EncryptedPayloadBase64,
    string NonceBase64,
    string? AuthTagBase64,
    string Algorithm,
    int KeyVersion,
    int SchemaVersion,
    string? MaskedIdentifier,
    string? LastFour,
    DateOnly? ExpiryDate,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    DateTime? ArchivedAt);

public sealed record UploadAttachmentRequest(
    Guid? AttachmentId,
    Guid VaultItemId,
    string ContentType,
    string? EncryptedFileNameBase64,
    string EncryptedContainerBase64);

public sealed record AttachmentMetadataResponse(
    Guid AttachmentId,
    Guid VaultItemId,
    string ContentType,
    long EncryptedSizeBytes,
    int KeyVersion,
    string Algorithm,
    DateTime CreatedAt);

public sealed record AttachmentDownloadResult(
    AttachmentMetadataResponse Metadata,
    byte[] EncryptedContainerBytes);
