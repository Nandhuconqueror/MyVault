using MyVault.Application.Auth;
using MyVault.Application.Interfaces;
using MyVault.Domain.Entities;
using MyVault.Domain.Security;

namespace MyVault.Application.Vault;

public sealed class VaultItemUseCases(
    IUserRepository users,
    IVaultItemRepository vaultItems,
    IAuditRepository audits)
{
    private async Task<User> RequireActiveUserAsync(AuthenticatedIdentity identity, CancellationToken ct)
    {
        var user = await users.GetBySubjectAsync(identity.IdentitySubject, ct)
            ?? throw new UnauthorizedAccessException("Authenticated user profile not found.");
        if (user.IsDeleted)
        {
            throw new UnauthorizedAccessException("Account is deleted.");
        }
        return user;
    }

    public async Task<VaultItemResponse> CreateAsync(
        AuthenticatedIdentity identity,
        CreateVaultItemRequest req,
        CancellationToken ct = default)
    {
        var user = await RequireActiveUserAsync(identity, ct);
        ProhibitedFieldsPolicy.EnsureAllowedFieldNames([req.Category]);

        var item = new VaultItem(
            req.VaultItemId ?? Guid.NewGuid(),
            user.UserId,
            req.ItemType,
            req.Category,
            req.DisplayName,
            Convert.FromBase64String(req.EncryptedPayloadBase64),
            Convert.FromBase64String(req.NonceBase64),
            string.IsNullOrEmpty(req.AuthTagBase64) ? null : Convert.FromBase64String(req.AuthTagBase64),
            req.Algorithm,
            req.KeyVersion,
            req.SchemaVersion,
            req.MaskedIdentifier,
            req.LastFour,
            req.ExpiryDate);

        await vaultItems.AddAsync(item, ct);
        await audits.AddAsync(
            new AuditEvent(user.UserId, "VaultItemCreated", identity.DeviceId, item.VaultItemId, identity.CorrelationId),
            ct);

        return Map(item);
    }

    public async Task<IReadOnlyList<VaultItemResponse>> ListAsync(
        AuthenticatedIdentity identity,
        VaultItemType? itemType = null,
        bool includeArchived = false,
        int page = 1,
        int pageSize = 50,
        CancellationToken ct = default)
    {
        var user = await RequireActiveUserAsync(identity, ct);
        var items = await vaultItems.ListByUserAsync(user.UserId, itemType, includeArchived, page, Math.Clamp(pageSize, 1, 100), ct);
        return items.Select(Map).ToList();
    }

    public async Task<VaultItemResponse> GetAsync(
        AuthenticatedIdentity identity,
        Guid vaultItemId,
        CancellationToken ct = default)
    {
        var user = await RequireActiveUserAsync(identity, ct);
        var item = await vaultItems.GetByIdAsync(vaultItemId, ct)
            ?? throw new KeyNotFoundException("Vault item not found.");

        if (item.UserId != user.UserId)
        {
            throw new UnauthorizedAccessException("Access denied.");
        }
        if (item.DeletedAt.HasValue)
        {
            throw new KeyNotFoundException("Vault item not found.");
        }

        return Map(item);
    }

    public async Task<VaultItemResponse> UpdateAsync(
        AuthenticatedIdentity identity,
        Guid vaultItemId,
        UpdateVaultItemRequest req,
        CancellationToken ct = default)
    {
        var user = await RequireActiveUserAsync(identity, ct);
        var item = await vaultItems.GetByIdAsync(vaultItemId, ct)
            ?? throw new KeyNotFoundException("Vault item not found.");

        if (item.UserId != user.UserId)
        {
            throw new UnauthorizedAccessException("Access denied.");
        }

        ProhibitedFieldsPolicy.EnsureAllowedFieldNames([req.Category]);

        item.Update(
            req.Category,
            req.DisplayName,
            Convert.FromBase64String(req.EncryptedPayloadBase64),
            Convert.FromBase64String(req.NonceBase64),
            string.IsNullOrEmpty(req.AuthTagBase64) ? null : Convert.FromBase64String(req.AuthTagBase64),
            req.Algorithm,
            req.KeyVersion,
            req.SchemaVersion,
            req.MaskedIdentifier,
            req.LastFour,
            req.ExpiryDate);

        await vaultItems.UpdateAsync(item, ct);
        await audits.AddAsync(
            new AuditEvent(user.UserId, "VaultItemUpdated", identity.DeviceId, item.VaultItemId, identity.CorrelationId),
            ct);

        return Map(item);
    }

    public async Task ArchiveAsync(AuthenticatedIdentity identity, Guid vaultItemId, CancellationToken ct = default)
    {
        var user = await RequireActiveUserAsync(identity, ct);
        var item = await vaultItems.GetByIdAsync(vaultItemId, ct)
            ?? throw new KeyNotFoundException("Vault item not found.");

        if (item.UserId != user.UserId)
        {
            throw new UnauthorizedAccessException("Access denied.");
        }

        item.Archive();
        await vaultItems.UpdateAsync(item, ct);
        await audits.AddAsync(
            new AuditEvent(user.UserId, "VaultItemArchived", identity.DeviceId, item.VaultItemId, identity.CorrelationId),
            ct);
    }

    public async Task DeleteAsync(AuthenticatedIdentity identity, Guid vaultItemId, CancellationToken ct = default)
    {
        var user = await RequireActiveUserAsync(identity, ct);
        var item = await vaultItems.GetByIdAsync(vaultItemId, ct)
            ?? throw new KeyNotFoundException("Vault item not found.");

        if (item.UserId != user.UserId)
        {
            throw new UnauthorizedAccessException("Access denied.");
        }

        item.MarkDeleted();
        await vaultItems.UpdateAsync(item, ct);
        await audits.AddAsync(
            new AuditEvent(user.UserId, "VaultItemDeleted", identity.DeviceId, item.VaultItemId, identity.CorrelationId),
            ct);
    }

    internal static VaultItemResponse Map(VaultItem x) => new(
        x.VaultItemId,
        x.ItemType.ToString(),
        x.Category,
        x.DisplayName,
        Convert.ToBase64String(x.EncryptedPayload),
        Convert.ToBase64String(x.Nonce),
        x.AuthTag is null ? null : Convert.ToBase64String(x.AuthTag),
        x.Algorithm,
        x.KeyVersion,
        x.SchemaVersion,
        x.MaskedIdentifier,
        x.LastFour,
        x.ExpiryDate,
        x.CreatedAt,
        x.UpdatedAt,
        x.ArchivedAt);
}

public sealed class AttachmentUseCases(
    IUserRepository users,
    IVaultItemRepository vaultItems,
    IAttachmentRepository attachments,
    IBlobStorageService blobs,
    IAuditRepository audits)
{
    private static readonly HashSet<string> AllowedContentTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "application/pdf",
        "image/jpeg",
        "image/png",
        "image/webp",
        "application/octet-stream"
    };

    private const int MaxEncryptedAttachmentBytes = 25 * 1024 * 1024; // 25 MiB

    public async Task<AttachmentMetadataResponse> UploadAsync(
        AuthenticatedIdentity identity,
        UploadAttachmentRequest req,
        CancellationToken ct = default)
    {
        var user = await users.GetBySubjectAsync(identity.IdentitySubject, ct)
            ?? throw new UnauthorizedAccessException("Authenticated user profile not found.");
        if (user.IsDeleted)
        {
            throw new UnauthorizedAccessException("Account is deleted.");
        }

        var parent = await vaultItems.GetByIdAsync(req.VaultItemId, ct)
            ?? throw new KeyNotFoundException("Parent vault item not found.");
        if (parent.UserId != user.UserId)
        {
            throw new UnauthorizedAccessException("Cannot attach to another user's vault item.");
        }
        if (parent.DeletedAt.HasValue)
        {
            throw new KeyNotFoundException("Parent vault item not found.");
        }

        if (!AllowedContentTypes.Contains(req.ContentType))
        {
            throw new ArgumentException($"Unsupported content type: {req.ContentType}");
        }

        var containerBytes = Convert.FromBase64String(req.EncryptedContainerBase64);
        if (containerBytes.Length > MaxEncryptedAttachmentBytes)
        {
            throw new ArgumentException("Attachment exceeds maximum allowed size.");
        }

        var header = MvaultHeaderValidator.ValidateAndExtract(containerBytes);

        var attachmentId = req.AttachmentId ?? Guid.NewGuid();
        var objectKey = $"{user.UserId:N}/{attachmentId:N}.mvault";

        await blobs.PutEncryptedBlobAsync(objectKey, containerBytes, ct);

        var attachment = new Attachment(
            attachmentId,
            parent.VaultItemId,
            user.UserId,
            objectKey,
            string.IsNullOrEmpty(req.EncryptedFileNameBase64) ? null : Convert.FromBase64String(req.EncryptedFileNameBase64),
            req.ContentType,
            containerBytes.LongLength,
            header.Nonce.ToArray(),
            header.AuthTag.ToArray(),
            "AES-256-GCM",
            header.KeyVersion);

        await attachments.AddAsync(attachment, ct);
        await audits.AddAsync(
            new AuditEvent(user.UserId, "AttachmentUploaded", identity.DeviceId, attachment.AttachmentId, identity.CorrelationId),
            ct);

        return Map(attachment);
    }

    public async Task<AttachmentDownloadResult> DownloadAsync(
        AuthenticatedIdentity identity,
        Guid attachmentId,
        CancellationToken ct = default)
    {
        var user = await users.GetBySubjectAsync(identity.IdentitySubject, ct)
            ?? throw new UnauthorizedAccessException("Authenticated user profile not found.");

        var attachment = await attachments.GetByIdAsync(attachmentId, ct)
            ?? throw new KeyNotFoundException("Attachment not found.");

        if (attachment.UserId != user.UserId)
        {
            throw new UnauthorizedAccessException("Access denied.");
        }
        if (attachment.DeletedAt.HasValue)
        {
            throw new KeyNotFoundException("Attachment not found.");
        }

        var bytes = await blobs.GetEncryptedBlobAsync(attachment.StorageObjectKey, ct)
            ?? throw new KeyNotFoundException("Encrypted blob not found.");

        return new AttachmentDownloadResult(Map(attachment), bytes);
    }

    public async Task DeleteAsync(
        AuthenticatedIdentity identity,
        Guid attachmentId,
        CancellationToken ct = default)
    {
        var user = await users.GetBySubjectAsync(identity.IdentitySubject, ct)
            ?? throw new UnauthorizedAccessException("Authenticated user profile not found.");

        var attachment = await attachments.GetByIdAsync(attachmentId, ct)
            ?? throw new KeyNotFoundException("Attachment not found.");

        if (attachment.UserId != user.UserId)
        {
            throw new UnauthorizedAccessException("Access denied.");
        }

        attachment.MarkDeleted();
        await attachments.UpdateAsync(attachment, ct);
        await blobs.DeleteEncryptedBlobAsync(attachment.StorageObjectKey, ct);
        await audits.AddAsync(
            new AuditEvent(user.UserId, "AttachmentDeleted", identity.DeviceId, attachment.AttachmentId, identity.CorrelationId),
            ct);
    }

    private static AttachmentMetadataResponse Map(Attachment a) => new(
        a.AttachmentId,
        a.VaultItemId,
        a.ContentType,
        a.EncryptedSizeBytes,
        a.KeyVersion,
        a.Algorithm,
        a.CreatedAt);
}
