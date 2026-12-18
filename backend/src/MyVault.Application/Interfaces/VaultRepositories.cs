using MyVault.Domain.Entities;

namespace MyVault.Application.Interfaces;

public interface IVaultItemRepository
{
    Task<VaultItem?> GetByIdAsync(Guid vaultItemId, CancellationToken ct = default);
    Task<IReadOnlyList<VaultItem>> ListByUserAsync(
        Guid userId,
        VaultItemType? itemType = null,
        bool includeArchived = false,
        int page = 1,
        int pageSize = 50,
        CancellationToken ct = default);
    Task AddAsync(VaultItem item, CancellationToken ct = default);
    Task UpdateAsync(VaultItem item, CancellationToken ct = default);
}

public interface IAttachmentRepository
{
    Task<Attachment?> GetByIdAsync(Guid attachmentId, CancellationToken ct = default);
    Task<IReadOnlyList<Attachment>> ListByVaultItemAsync(Guid vaultItemId, Guid userId, CancellationToken ct = default);
    Task AddAsync(Attachment attachment, CancellationToken ct = default);
    Task UpdateAsync(Attachment attachment, CancellationToken ct = default);
}

public interface IBlobStorageService
{
    Task PutEncryptedBlobAsync(string objectKey, ReadOnlyMemory<byte> ciphertextBytes, CancellationToken ct = default);
    Task<byte[]?> GetEncryptedBlobAsync(string objectKey, CancellationToken ct = default);
    Task DeleteEncryptedBlobAsync(string objectKey, CancellationToken ct = default);
}
