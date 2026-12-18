using MyVault.Domain.Scheduling;

namespace MyVault.Domain.Entities;

public enum ReminderStatus
{
    Active = 1,
    Completed = 2,
    Paused = 3
}

public enum DeliveryStatus
{
    Pending = 1,
    Sent = 2,
    Failed = 3,
    Cancelled = 4
}

public sealed class Reminder
{
    public Guid ReminderId { get; private set; }
    public Guid UserId { get; private set; }
    public byte[] TitleCiphertext { get; private set; } = [];
    public byte[]? AmountCiphertext { get; private set; }
    public DateTime DueAtUtc { get; private set; }
    public string TimeZoneId { get; private set; } = "UTC";
    public string? RecurrenceRule { get; private set; }
    public string? ReminderOffsetsJson { get; private set; }
    public ReminderStatus Status { get; private set; }
    public DateTime? NextFireAtUtc { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public DateTime UpdatedAt { get; private set; }
    public DateTime? DeletedAt { get; private set; }

    private Reminder() { }

    public Reminder(
        Guid reminderId,
        Guid userId,
        byte[] titleCiphertext,
        byte[]? amountCiphertext,
        DateTime dueAtUtc,
        string timeZoneId,
        string? recurrenceRule,
        string? reminderOffsetsJson)
    {
        if (reminderId == Guid.Empty) throw new ArgumentException("ReminderId is required.", nameof(reminderId));
        if (userId == Guid.Empty) throw new ArgumentException("UserId is required.", nameof(userId));
        if (titleCiphertext.Length == 0) throw new ArgumentException("TitleCiphertext is required.", nameof(titleCiphertext));

        _ = RecurrenceCalculator.ResolveTimeZone(timeZoneId);

        ReminderId = reminderId;
        UserId = userId;
        TitleCiphertext = titleCiphertext;
        AmountCiphertext = amountCiphertext;
        DueAtUtc = DateTime.SpecifyKind(dueAtUtc, DateTimeKind.Utc);
        TimeZoneId = string.IsNullOrWhiteSpace(timeZoneId) ? "UTC" : timeZoneId.Trim();
        RecurrenceRule = string.IsNullOrWhiteSpace(recurrenceRule) ? null : recurrenceRule.Trim().ToUpperInvariant();
        ReminderOffsetsJson = reminderOffsetsJson;
        Status = ReminderStatus.Active;
        NextFireAtUtc = DueAtUtc;
        CreatedAt = DateTime.UtcNow;
        UpdatedAt = CreatedAt;
    }

    public void Update(
        byte[] titleCiphertext,
        byte[]? amountCiphertext,
        DateTime dueAtUtc,
        string timeZoneId,
        string? recurrenceRule,
        string? reminderOffsetsJson)
    {
        if (DeletedAt.HasValue) throw new InvalidOperationException("Cannot update deleted reminder.");
        if (titleCiphertext.Length == 0) throw new ArgumentException("TitleCiphertext is required.", nameof(titleCiphertext));
        _ = RecurrenceCalculator.ResolveTimeZone(timeZoneId);

        TitleCiphertext = titleCiphertext;
        AmountCiphertext = amountCiphertext;
        DueAtUtc = DateTime.SpecifyKind(dueAtUtc, DateTimeKind.Utc);
        TimeZoneId = string.IsNullOrWhiteSpace(timeZoneId) ? "UTC" : timeZoneId.Trim();
        RecurrenceRule = string.IsNullOrWhiteSpace(recurrenceRule) ? null : recurrenceRule.Trim().ToUpperInvariant();
        ReminderOffsetsJson = reminderOffsetsJson;
        if (Status == ReminderStatus.Active)
        {
            NextFireAtUtc = DueAtUtc;
        }
        UpdatedAt = DateTime.UtcNow;
    }

    public void Complete()
    {
        var next = RecurrenceCalculator.ComputeNextOccurrenceUtc(DueAtUtc, TimeZoneId, RecurrenceRule);
        if (next.HasValue)
        {
            DueAtUtc = next.Value;
            NextFireAtUtc = next.Value;
            Status = ReminderStatus.Active;
        }
        else
        {
            Status = ReminderStatus.Completed;
            NextFireAtUtc = null;
        }
        UpdatedAt = DateTime.UtcNow;
    }

    public void Snooze(DateTime snoozeUntilUtc)
    {
        if (Status == ReminderStatus.Completed) throw new InvalidOperationException("Completed reminder cannot be snoozed.");
        NextFireAtUtc = DateTime.SpecifyKind(snoozeUntilUtc, DateTimeKind.Utc);
        Status = ReminderStatus.Active;
        UpdatedAt = DateTime.UtcNow;
    }

    public void AdvanceScheduleAfterFire()
    {
        var next = RecurrenceCalculator.ComputeNextOccurrenceUtc(DueAtUtc, TimeZoneId, RecurrenceRule);
        if (next.HasValue)
        {
            DueAtUtc = next.Value;
            NextFireAtUtc = next.Value;
        }
        else
        {
            NextFireAtUtc = null;
        }
        UpdatedAt = DateTime.UtcNow;
    }

    public void MarkDeleted()
    {
        DeletedAt ??= DateTime.UtcNow;
        NextFireAtUtc = null;
        UpdatedAt = DateTime.UtcNow;
    }
}

public sealed class ReminderDelivery
{
    public Guid DeliveryId { get; private set; }
    public Guid ReminderId { get; private set; }
    public Guid? DeviceId { get; private set; }
    public string IdempotencyKey { get; private set; } = string.Empty;
    public DateTime ScheduledAtUtc { get; private set; }
    public DateTime? AttemptedAtUtc { get; private set; }
    public DateTime? DeliveredAtUtc { get; private set; }
    public DeliveryStatus Status { get; private set; }
    public string? ProviderMessageId { get; private set; }
    public int RetryCount { get; private set; }

    private ReminderDelivery() { }

    public ReminderDelivery(Guid reminderId, Guid? deviceId, string idempotencyKey, DateTime scheduledAtUtc)
    {
        if (string.IsNullOrWhiteSpace(idempotencyKey)) throw new ArgumentException("IdempotencyKey is required.", nameof(idempotencyKey));
        DeliveryId = Guid.NewGuid();
        ReminderId = reminderId;
        DeviceId = deviceId;
        IdempotencyKey = idempotencyKey;
        ScheduledAtUtc = DateTime.SpecifyKind(scheduledAtUtc, DateTimeKind.Utc);
        Status = DeliveryStatus.Pending;
    }

    public void MarkSent(string? providerMessageId)
    {
        AttemptedAtUtc = DateTime.UtcNow;
        DeliveredAtUtc = AttemptedAtUtc;
        Status = DeliveryStatus.Sent;
        ProviderMessageId = providerMessageId;
    }

    public void MarkFailed()
    {
        AttemptedAtUtc = DateTime.UtcNow;
        RetryCount += 1;
        Status = DeliveryStatus.Failed;
    }
}
