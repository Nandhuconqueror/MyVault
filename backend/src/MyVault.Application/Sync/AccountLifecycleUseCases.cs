using MyVault.Application.Auth;
using MyVault.Application.Interfaces;
using MyVault.Application.Vault;
using MyVault.Domain.Entities;

namespace MyVault.Application.Sync;

public sealed record StoreWrappedKeyRequest(
    Guid? WrappedVaultKeyId,
    Guid? DeviceId,
    int KeyVersion,
    string WrappedKeyMaterialBase64,
    string WrappingAlgorithm);

public sealed record WrappedKeyResponse(
    Guid WrappedVaultKeyId,
    Guid? DeviceId,
    int KeyVersion,
    string WrappedKeyMaterialBase64,
    string WrappingAlgorithm,
    DateTime CreatedAt);

public sealed record AccountExportResponse(
    Guid UserId,
    string Email,
    DateTime ExportedAtUtc,
    IReadOnlyList<VaultItemResponse> VaultItems,
    IReadOnlyList<WrappedKeyResponse> WrappedKeys);

public sealed class AccountLifecycleUseCases(
    IUserRepository users,
    IDeviceRepository devices,
    IVaultItemRepository vaultItems,
    IAttachmentRepository attachments,
    IWrappedKeyRepository wrappedKeys,
    IBlobStorageService blobs,
    IAuditRepository audits)
{
    private async Task<User> RequireActiveUserAsync(AuthenticatedIdentity identity, CancellationToken ct)
    {
        var user = await users.GetBySubjectAsync(identity.IdentitySubject, ct)
            ?? throw new UnauthorizedAccessException("Authenticated user profile not found.");
        if (user.IsDeleted) throw new UnauthorizedAccessException("Account is deleted.");
        return user;
    }

    public async Task<WrappedKeyResponse> StoreWrappedKeyAsync(
        AuthenticatedIdentity identity,
        StoreWrappedKeyRequest req,
        CancellationToken ct = default)
    {
        var user = await RequireActiveUserAsync(identity, ct);
        var entity = new WrappedVaultKey(
            req.WrappedVaultKeyId ?? Guid.NewGuid(),
            user.UserId,
            req.DeviceId,
            req.KeyVersion,
            Convert.FromBase64String(req.WrappedKeyMaterialBase64),
            req.WrappingAlgorithm);

        await wrappedKeys.AddAsync(entity, ct);
        await audits.AddAsync(new AuditEvent(user.UserId, "WrappedKeyStored", identity.DeviceId, entity.WrappedVaultKeyId, identity.CorrelationId), ct);

        return Map(entity);
    }

    public async Task<IReadOnlyList<WrappedKeyResponse>> ListWrappedKeysAsync(
        AuthenticatedIdentity identity,
        CancellationToken ct = default)
    {
        var user = await RequireActiveUserAsync(identity, ct);
        var list = await wrappedKeys.ListActiveByUserAsync(user.UserId, ct);
        return list.Select(Map).ToList();
    }

    public async Task<AccountExportResponse> ExportAccountDataAsync(
        AuthenticatedIdentity identity,
        CancellationToken ct = default)
    {
        var user = await RequireActiveUserAsync(identity, ct);
        var items = await vaultItems.ListByUserAsync(user.UserId, null, true, 1, 1000, ct);
        var keys = await wrappedKeys.ListActiveByUserAsync(user.UserId, ct);

        await audits.AddAsync(new AuditEvent(user.UserId, "AccountExportRequested", identity.DeviceId, user.UserId, identity.CorrelationId), ct);

        return new AccountExportResponse(
            user.UserId,
            user.Email,
            DateTime.UtcNow,
            items.Select(VaultItemUseCases.Map).ToList(),
            keys.Select(Map).ToList());
    }

    public async Task DeleteAccountAsync(AuthenticatedIdentity identity, CancellationToken ct = default)
    {
        var user = await RequireActiveUserAsync(identity, ct);

        var userDevices = await devices.ListByUserAsync(user.UserId, ct);
        foreach (var d in userDevices)
        {
            d.Revoke();
            await devices.UpdateAsync(d, ct);
        }

        var keys = await wrappedKeys.ListActiveByUserAsync(user.UserId, ct);
        foreach (var k in keys)
        {
            k.Revoke();
            await wrappedKeys.UpdateAsync(k, ct);
        }

        var items = await vaultItems.ListByUserAsync(user.UserId, null, true, 1, 1000, ct);
        foreach (var item in items)
        {
            var itemAttachments = await attachments.ListByVaultItemAsync(item.VaultItemId, user.UserId, ct);
            foreach (var att in itemAttachments)
            {
                att.MarkDeleted();
                await attachments.UpdateAsync(att, ct);
                await blobs.DeleteEncryptedBlobAsync(att.StorageObjectKey, ct);
            }
            item.MarkDeleted();
            await vaultItems.UpdateAsync(item, ct);
        }

        user.MarkDeleted();
        await users.UpdateAsync(user, ct);
        await audits.AddAsync(new AuditEvent(user.UserId, "AccountDeleted", identity.DeviceId, user.UserId, identity.CorrelationId), ct);
    }

    private static WrappedKeyResponse Map(WrappedVaultKey k) => new(
        k.WrappedVaultKeyId,
        k.DeviceId,
        k.KeyVersion,
        Convert.ToBase64String(k.WrappedKeyMaterial),
        k.WrappingAlgorithm,
        k.CreatedAt);
}
