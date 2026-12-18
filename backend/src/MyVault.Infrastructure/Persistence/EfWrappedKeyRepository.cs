using Microsoft.EntityFrameworkCore;
using MyVault.Application.Interfaces;
using MyVault.Domain.Entities;

namespace MyVault.Infrastructure.Persistence;

public sealed class EfWrappedKeyRepository(MyVaultDbContext db) : IWrappedKeyRepository
{
    public Task<WrappedVaultKey?> GetByIdAsync(Guid wrappedVaultKeyId, CancellationToken ct = default)
        => db.WrappedVaultKeys.FirstOrDefaultAsync(x => x.WrappedVaultKeyId == wrappedVaultKeyId, ct);

    public async Task<IReadOnlyList<WrappedVaultKey>> ListActiveByUserAsync(Guid userId, CancellationToken ct = default)
        => await db.WrappedVaultKeys
            .Where(x => x.UserId == userId && x.RevokedAt == null)
            .OrderByDescending(x => x.KeyVersion)
            .ToListAsync(ct);

    public async Task AddAsync(WrappedVaultKey key, CancellationToken ct = default)
    {
        await db.WrappedVaultKeys.AddAsync(key, ct);
        await db.SaveChangesAsync(ct);
    }

    public async Task UpdateAsync(WrappedVaultKey key, CancellationToken ct = default)
    {
        db.WrappedVaultKeys.Update(key);
        await db.SaveChangesAsync(ct);
    }
}
