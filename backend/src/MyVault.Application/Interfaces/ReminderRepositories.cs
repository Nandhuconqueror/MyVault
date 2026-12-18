using MyVault.Domain.Entities;

namespace MyVault.Application.Interfaces;

public interface IReminderRepository
{
    Task<Reminder?> GetByIdAsync(Guid reminderId, CancellationToken ct = default);
    Task<IReadOnlyList<Reminder>> ListByUserAsync(Guid userId, CancellationToken ct = default);
    Task<IReadOnlyList<Reminder>> ListDueAsync(DateTime utcNow, int batchSize = 100, CancellationToken ct = default);
    Task AddAsync(Reminder reminder, CancellationToken ct = default);
    Task UpdateAsync(Reminder reminder, CancellationToken ct = default);
}

public interface IReminderDeliveryRepository
{
    Task<bool> ExistsByIdempotencyKeyAsync(string idempotencyKey, CancellationToken ct = default);
    Task AddAsync(ReminderDelivery delivery, CancellationToken ct = default);
    Task UpdateAsync(ReminderDelivery delivery, CancellationToken ct = default);
}

public interface IPushNotificationSender
{
    Task<string?> SendGenericReminderAsync(Guid userId, Guid reminderId, string genericMessage, CancellationToken ct = default);
}
