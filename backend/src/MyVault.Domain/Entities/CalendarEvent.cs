namespace MyVault.Domain.Entities;

public enum CalendarEventType
{
    Birthday = 1,
    Anniversary = 2,
    Renewal = 3,
    Custom = 4
}

public sealed class CalendarEvent
{
    public Guid CalendarEventId { get; private set; }
    public Guid UserId { get; private set; }
    public byte[] TitleCiphertext { get; private set; } = [];
    public byte[]? NotesCiphertext { get; private set; }
    public CalendarEventType EventType { get; private set; }
    public DateOnly EventDate { get; private set; }
    public string TimeZoneId { get; private set; } = "UTC";
    public string? RecurrenceRule { get; private set; }
    public string? ReminderOffsetsJson { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public DateTime UpdatedAt { get; private set; }
    public DateTime? DeletedAt { get; private set; }

    private CalendarEvent() { }

    public CalendarEvent(
        Guid calendarEventId,
        Guid userId,
        byte[] titleCiphertext,
        byte[]? notesCiphertext,
        CalendarEventType eventType,
        DateOnly eventDate,
        string timeZoneId,
        string? recurrenceRule,
        string? reminderOffsetsJson)
    {
        if (calendarEventId == Guid.Empty) throw new ArgumentException("CalendarEventId is required.", nameof(calendarEventId));
        if (userId == Guid.Empty) throw new ArgumentException("UserId is required.", nameof(userId));
        if (titleCiphertext.Length == 0) throw new ArgumentException("TitleCiphertext is required.", nameof(titleCiphertext));

        CalendarEventId = calendarEventId;
        UserId = userId;
        TitleCiphertext = titleCiphertext;
        NotesCiphertext = notesCiphertext;
        EventType = eventType;
        EventDate = eventDate;
        TimeZoneId = string.IsNullOrWhiteSpace(timeZoneId) ? "UTC" : timeZoneId.Trim();
        RecurrenceRule = string.IsNullOrWhiteSpace(recurrenceRule) ? null : recurrenceRule.Trim().ToUpperInvariant();
        ReminderOffsetsJson = reminderOffsetsJson;
        CreatedAt = DateTime.UtcNow;
        UpdatedAt = CreatedAt;
    }

    public void Update(
        byte[] titleCiphertext,
        byte[]? notesCiphertext,
        CalendarEventType eventType,
        DateOnly eventDate,
        string timeZoneId,
        string? recurrenceRule,
        string? reminderOffsetsJson)
    {
        if (DeletedAt.HasValue) throw new InvalidOperationException("Cannot update deleted event.");
        if (titleCiphertext.Length == 0) throw new ArgumentException("TitleCiphertext is required.", nameof(titleCiphertext));

        TitleCiphertext = titleCiphertext;
        NotesCiphertext = notesCiphertext;
        EventType = eventType;
        EventDate = eventDate;
        TimeZoneId = string.IsNullOrWhiteSpace(timeZoneId) ? "UTC" : timeZoneId.Trim();
        RecurrenceRule = string.IsNullOrWhiteSpace(recurrenceRule) ? null : recurrenceRule.Trim().ToUpperInvariant();
        ReminderOffsetsJson = reminderOffsetsJson;
        UpdatedAt = DateTime.UtcNow;
    }

    public void MarkDeleted()
    {
        DeletedAt ??= DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
    }
}
