using Microsoft.EntityFrameworkCore;
using MyVault.Application.Interfaces;
using MyVault.Domain.Entities;

namespace MyVault.Infrastructure.Persistence;

public sealed class EfReminderRepository(MyVaultDbContext db) : IReminderRepository
{
    public Task<Reminder?> GetByIdAsync(Guid reminderId, CancellationToken ct = default)
        => db.Reminders.FirstOrDefaultAsync(x => x.ReminderId == reminderId, ct);

    public async Task<IReadOnlyList<Reminder>> ListByUserAsync(Guid userId, CancellationToken ct = default)
        => await db.Reminders
            .Where(x => x.UserId == userId && x.DeletedAt == null)
            .OrderBy(x => x.DueAtUtc)
            .ToListAsync(ct);

    public async Task<IReadOnlyList<Reminder>> ListDueAsync(DateTime utcNow, int batchSize = 100, CancellationToken ct = default)
        => await db.Reminders
            .Where(x => x.DeletedAt == null && x.Status == ReminderStatus.Active && x.NextFireAtUtc != null && x.NextFireAtUtc <= utcNow)
            .OrderBy(x => x.NextFireAtUtc)
            .Take(batchSize)
            .ToListAsync(ct);

    public async Task AddAsync(Reminder reminder, CancellationToken ct = default)
    {
        await db.Reminders.AddAsync(reminder, ct);
        await db.SaveChangesAsync(ct);
    }

    public async Task UpdateAsync(Reminder reminder, CancellationToken ct = default)
    {
        db.Reminders.Update(reminder);
        await db.SaveChangesAsync(ct);
    }
}

public sealed class EfReminderDeliveryRepository(MyVaultDbContext db) : IReminderDeliveryRepository
{
    public Task<bool> ExistsByIdempotencyKeyAsync(string idempotencyKey, CancellationToken ct = default)
        => db.ReminderDeliveries.AnyAsync(x => x.IdempotencyKey == idempotencyKey, ct);

    public async Task AddAsync(ReminderDelivery delivery, CancellationToken ct = default)
    {
        await db.ReminderDeliveries.AddAsync(delivery, ct);
        await db.SaveChangesAsync(ct);
    }

    public async Task UpdateAsync(ReminderDelivery delivery, CancellationToken ct = default)
    {
        db.ReminderDeliveries.Update(delivery);
        await db.SaveChangesAsync(ct);
    }
}
