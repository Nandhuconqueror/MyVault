using Microsoft.EntityFrameworkCore;
using MyVault.Application.Interfaces;
using MyVault.Domain.Entities;

namespace MyVault.Infrastructure.Persistence;

public sealed class EfUserRepository(MyVaultDbContext db) : IUserRepository
{
    public Task<User?> GetByIdAsync(Guid userId, CancellationToken ct = default)
        => db.Users.FirstOrDefaultAsync(x => x.UserId == userId, ct);

    public Task<User?> GetBySubjectAsync(string identitySubject, CancellationToken ct = default)
        => db.Users.FirstOrDefaultAsync(x => x.IdentitySubject == identitySubject, ct);

    public async Task AddAsync(User user, CancellationToken ct = default)
    {
        await db.Users.AddAsync(user, ct);
        await db.SaveChangesAsync(ct);
    }

    public async Task UpdateAsync(User user, CancellationToken ct = default)
    {
        db.Users.Update(user);
        await db.SaveChangesAsync(ct);
    }
}

public sealed class EfDeviceRepository(MyVaultDbContext db) : IDeviceRepository
{
    public Task<Device?> GetByIdAsync(Guid deviceId, CancellationToken ct = default)
        => db.Devices.FirstOrDefaultAsync(x => x.DeviceId == deviceId, ct);

    public async Task<IReadOnlyList<Device>> ListByUserAsync(Guid userId, CancellationToken ct = default)
        => await db.Devices
            .Where(x => x.UserId == userId)
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync(ct);

    public async Task AddAsync(Device device, CancellationToken ct = default)
    {
        await db.Devices.AddAsync(device, ct);
        await db.SaveChangesAsync(ct);
    }

    public async Task UpdateAsync(Device device, CancellationToken ct = default)
    {
        db.Devices.Update(device);
        await db.SaveChangesAsync(ct);
    }
}

public sealed class EfAuditRepository(MyVaultDbContext db) : IAuditRepository
{
    public async Task AddAsync(AuditEvent auditEvent, CancellationToken ct = default)
    {
        await db.AuditEvents.AddAsync(auditEvent, ct);
        await db.SaveChangesAsync(ct);
    }

    public async Task<IReadOnlyList<AuditEvent>> ListByUserAsync(Guid userId, CancellationToken ct = default)
        => await db.AuditEvents
            .Where(x => x.UserId == userId)
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync(ct);
}

public sealed class EfVaultItemRepository(MyVaultDbContext db) : IVaultItemRepository
{
    public Task<VaultItem?> GetByIdAsync(Guid vaultItemId, CancellationToken ct = default)
        => db.VaultItems.FirstOrDefaultAsync(x => x.VaultItemId == vaultItemId, ct);

    public async Task<IReadOnlyList<VaultItem>> ListByUserAsync(
        Guid userId,
        VaultItemType? itemType = null,
        bool includeArchived = false,
        int page = 1,
        int pageSize = 50,
        CancellationToken ct = default)
    {
        var query = db.VaultItems
            .Where(x => x.UserId == userId && x.DeletedAt == null);

        if (itemType.HasValue)
        {
            query = query.Where(x => x.ItemType == itemType.Value);
        }

        if (!includeArchived)
        {
            query = query.Where(x => x.ArchivedAt == null);
        }

        return await query
            .OrderByDescending(x => x.UpdatedAt)
            .Skip((Math.Max(page, 1) - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);
    }

    public async Task AddAsync(VaultItem item, CancellationToken ct = default)
    {
        await db.VaultItems.AddAsync(item, ct);
        await db.SaveChangesAsync(ct);
    }

    public async Task UpdateAsync(VaultItem item, CancellationToken ct = default)
    {
        db.VaultItems.Update(item);
        await db.SaveChangesAsync(ct);
    }
}

public sealed class EfAttachmentRepository(MyVaultDbContext db) : IAttachmentRepository
{
    public Task<Attachment?> GetByIdAsync(Guid attachmentId, CancellationToken ct = default)
        => db.Attachments.FirstOrDefaultAsync(x => x.AttachmentId == attachmentId, ct);

    public async Task<IReadOnlyList<Attachment>> ListByVaultItemAsync(Guid vaultItemId, Guid userId, CancellationToken ct = default)
        => await db.Attachments
            .Where(x => x.VaultItemId == vaultItemId && x.UserId == userId && x.DeletedAt == null)
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync(ct);

    public async Task AddAsync(Attachment attachment, CancellationToken ct = default)
    {
        await db.Attachments.AddAsync(attachment, ct);
        await db.SaveChangesAsync(ct);
    }

    public async Task UpdateAsync(Attachment attachment, CancellationToken ct = default)
    {
        db.Attachments.Update(attachment);
        await db.SaveChangesAsync(ct);
    }
}
