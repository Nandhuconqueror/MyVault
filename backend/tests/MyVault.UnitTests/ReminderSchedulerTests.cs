using Microsoft.EntityFrameworkCore;
using MyVault.Application.Interfaces;
using MyVault.Application.Reminders;
using MyVault.Domain.Entities;
using MyVault.Domain.Scheduling;
using MyVault.Infrastructure.Persistence;

namespace MyVault.UnitTests;

public sealed class ReminderSchedulerTests
{
    private sealed class FakePushSender : IPushNotificationSender
    {
        public List<(Guid UserId, Guid ReminderId, string Message)> Sent { get; } = [];

        public Task<string?> SendGenericReminderAsync(
            Guid userId,
            Guid reminderId,
            string genericMessage,
            CancellationToken ct = default)
        {
            Sent.Add((userId, reminderId, genericMessage));
            return Task.FromResult<string?>($"msg-{Sent.Count}");
        }
    }

    [Fact]
    public void RecurrenceCalculator_PreservesLocalWallClockAcrossDstSpringForward()
    {
        // 2026-03-07 09:00 EST (UTC-5) = 2026-03-07 14:00 UTC
        // Next day 2026-03-08 is DST spring-forward in America/New_York -> 09:00 EDT (UTC-4) = 13:00 UTC
        var dueUtc = new DateTime(2026, 3, 7, 14, 0, 0, DateTimeKind.Utc);
        var nextUtc = RecurrenceCalculator.ComputeNextOccurrenceUtc(dueUtc, "America/New_York", "DAILY");

        Assert.Equal(new DateTime(2026, 3, 8, 13, 0, 0, DateTimeKind.Utc), nextUtc);
    }

    [Fact]
    public void RecurrenceCalculator_ClampsMonthlyEndOfMonth()
    {
        var jan31Utc = new DateTime(2026, 1, 31, 9, 0, 0, DateTimeKind.Utc);
        var febUtc = RecurrenceCalculator.ComputeNextOccurrenceUtc(jan31Utc, "UTC", "MONTHLY");
        Assert.Equal(new DateTime(2026, 2, 28, 9, 0, 0, DateTimeKind.Utc), febUtc);
    }

    [Fact]
    public async Task Scheduler_SendsGenericPushOnce_AndPreventsDuplicateDelivery()
    {
        var options = new DbContextOptionsBuilder<MyVaultDbContext>()
            .UseInMemoryDatabase($"SchedulerTest_{Guid.NewGuid():N}")
            .Options;

        await using var db = new MyVaultDbContext(options);
        var remindersRepo = new EfReminderRepository(db);
        var deliveriesRepo = new EfReminderDeliveryRepository(db);
        var push = new FakePushSender();

        var dueAt = new DateTime(2026, 12, 20, 9, 0, 0, DateTimeKind.Utc);
        var reminder = new Reminder(
            Guid.NewGuid(),
            Guid.NewGuid(),
            "encrypted-title"u8.ToArray(),
            null,
            dueAt,
            "Asia/Kolkata",
            "NONE",
            "[0]");
        await remindersRepo.AddAsync(reminder);

        var scheduler = new ReminderSchedulerService(remindersRepo, deliveriesRepo, push);

        // First run at due time -> sends 1 generic notification
        var count1 = await scheduler.ProcessDueRemindersAsync(dueAt);
        Assert.Equal(1, count1);
        Assert.Single(push.Sent);
        Assert.Equal("You have a reminder.", push.Sent[0].Message);

        // Second run at same time -> idempotency prevents duplicate send
        var count2 = await scheduler.ProcessDueRemindersAsync(dueAt);
        Assert.Equal(0, count2);
        Assert.Single(push.Sent);
    }
}
