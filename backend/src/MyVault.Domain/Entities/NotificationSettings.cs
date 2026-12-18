namespace MyVault.Domain.Entities;

public sealed class NotificationPreference
{
    public Guid NotificationPreferenceId { get; private set; }
    public Guid UserId { get; private set; }
    public bool PaymentRemindersEnabled { get; private set; }
    public bool CalendarRemindersEnabled { get; private set; }
    public TimeOnly? QuietHoursStart { get; private set; }
    public TimeOnly? QuietHoursEnd { get; private set; }
    public string TimeZoneId { get; private set; } = "UTC";
    public DateTime UpdatedAt { get; private set; }

    private NotificationPreference() { }

    public NotificationPreference(Guid userId, string timeZoneId = "UTC")
    {
        if (userId == Guid.Empty) throw new ArgumentException("UserId is required.", nameof(userId));
        NotificationPreferenceId = Guid.NewGuid();
        UserId = userId;
        PaymentRemindersEnabled = true;
        CalendarRemindersEnabled = true;
        TimeZoneId = string.IsNullOrWhiteSpace(timeZoneId) ? "UTC" : timeZoneId.Trim();
        UpdatedAt = DateTime.UtcNow;
    }

    public void Update(
        bool paymentRemindersEnabled,
        bool calendarRemindersEnabled,
        TimeOnly? quietHoursStart,
        TimeOnly? quietHoursEnd,
        string timeZoneId)
    {
        PaymentRemindersEnabled = paymentRemindersEnabled;
        CalendarRemindersEnabled = calendarRemindersEnabled;
        QuietHoursStart = quietHoursStart;
        QuietHoursEnd = quietHoursEnd;
        TimeZoneId = string.IsNullOrWhiteSpace(timeZoneId) ? "UTC" : timeZoneId.Trim();
        UpdatedAt = DateTime.UtcNow;
    }
}

public sealed class NotificationEndpoint
{
    public Guid NotificationEndpointId { get; private set; }
    public Guid UserId { get; private set; }
    public Guid DeviceId { get; private set; }
    public string Provider { get; private set; } = string.Empty;
    public byte[] TokenCiphertext { get; private set; } = [];
    public bool IsEnabled { get; private set; }
    public DateTime UpdatedAt { get; private set; }

    private NotificationEndpoint() { }

    public NotificationEndpoint(Guid userId, Guid deviceId, string provider, byte[] tokenCiphertext, bool isEnabled)
    {
        if (userId == Guid.Empty) throw new ArgumentException("UserId is required.", nameof(userId));
        if (deviceId == Guid.Empty) throw new ArgumentException("DeviceId is required.", nameof(deviceId));
        if (string.IsNullOrWhiteSpace(provider)) throw new ArgumentException("Provider is required.", nameof(provider));
        if (tokenCiphertext.Length == 0) throw new ArgumentException("TokenCiphertext is required.", nameof(tokenCiphertext));

        NotificationEndpointId = Guid.NewGuid();
        UserId = userId;
        DeviceId = deviceId;
        Provider = provider.Trim().ToUpperInvariant();
        TokenCiphertext = tokenCiphertext;
        IsEnabled = isEnabled;
        UpdatedAt = DateTime.UtcNow;
    }

    public void UpdateToken(byte[] tokenCiphertext, bool isEnabled)
    {
        if (tokenCiphertext.Length == 0) throw new ArgumentException("TokenCiphertext is required.", nameof(tokenCiphertext));
        TokenCiphertext = tokenCiphertext;
        IsEnabled = isEnabled;
        UpdatedAt = DateTime.UtcNow;
    }
}
