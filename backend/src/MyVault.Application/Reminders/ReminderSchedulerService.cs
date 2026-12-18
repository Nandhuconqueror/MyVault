using MyVault.Application.Interfaces;
using MyVault.Domain.Entities;

namespace MyVault.Application.Reminders;

public sealed class ReminderSchedulerService(
    IReminderRepository reminders,
    IReminderDeliveryRepository deliveries,
    IPushNotificationSender pushSender)
{
    public const string GenericLockScreenMessage = "You have a reminder.";

    public async Task<int> ProcessDueRemindersAsync(DateTime utcNow, CancellationToken ct = default)
    {
        var dueList = await reminders.ListDueAsync(utcNow, 100, ct);
        var sentCount = 0;

        foreach (var reminder in dueList)
        {
            if (!reminder.NextFireAtUtc.HasValue)
            {
                continue;
            }

            var scheduledAt = reminder.NextFireAtUtc.Value;
            var idempotencyKey = $"{reminder.ReminderId:N}:{scheduledAt:yyyyMMddHHmm}";

            if (await deliveries.ExistsByIdempotencyKeyAsync(idempotencyKey, ct))
            {
                continue;
            }

            var delivery = new ReminderDelivery(reminder.ReminderId, null, idempotencyKey, scheduledAt);
            await deliveries.AddAsync(delivery, ct);

            try
            {
                var msgId = await pushSender.SendGenericReminderAsync(
                    reminder.UserId,
                    reminder.ReminderId,
                    GenericLockScreenMessage,
                    ct);
                delivery.MarkSent(msgId);
                await deliveries.UpdateAsync(delivery, ct);
                reminder.AdvanceScheduleAfterFire();
                await reminders.UpdateAsync(reminder, ct);
                sentCount++;
            }
            catch
            {
                delivery.MarkFailed();
                await deliveries.UpdateAsync(delivery, ct);
            }
        }

        return sentCount;
    }
}
