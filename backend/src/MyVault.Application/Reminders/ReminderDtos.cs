namespace MyVault.Application.Reminders;

public sealed record CreateReminderRequest(
    Guid? ReminderId,
    string TitleCiphertextBase64,
    string? AmountCiphertextBase64,
    DateTime DueAtUtc,
    string TimeZoneId,
    string? RecurrenceRule,
    string? ReminderOffsetsJson);

public sealed record UpdateReminderRequest(
    string TitleCiphertextBase64,
    string? AmountCiphertextBase64,
    DateTime DueAtUtc,
    string TimeZoneId,
    string? RecurrenceRule,
    string? ReminderOffsetsJson);

public sealed record SnoozeReminderRequest(DateTime SnoozeUntilUtc);

public sealed record ReminderResponse(
    Guid ReminderId,
    string TitleCiphertextBase64,
    string? AmountCiphertextBase64,
    DateTime DueAtUtc,
    string TimeZoneId,
    string? RecurrenceRule,
    string? ReminderOffsetsJson,
    string Status,
    DateTime? NextFireAtUtc,
    DateTime CreatedAt,
    DateTime UpdatedAt);
