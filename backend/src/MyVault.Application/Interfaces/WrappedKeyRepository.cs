using MyVault.Domain.Entities;

namespace MyVault.Application.Interfaces;

public interface IWrappedKeyRepository
{
    Task<WrappedVaultKey?> GetByIdAsync(Guid wrappedVaultKeyId, CancellationToken ct = default);
    Task<IReadOnlyList<WrappedVaultKey>> ListActiveByUserAsync(Guid userId, CancellationToken ct = default);
    Task AddAsync(WrappedVaultKey key, CancellationToken ct = default);
    Task UpdateAsync(WrappedVaultKey key, CancellationToken ct = default);
}
