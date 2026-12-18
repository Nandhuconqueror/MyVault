namespace MyVault.Domain.Entities;

public sealed class Device
{
    public Guid DeviceId { get; private set; }
    public Guid UserId { get; private set; }
    public string DeviceName { get; private set; }
    public DevicePlatform Platform { get; private set; }
    public bool PushEnabled { get; private set; }
    public DateTime? LastSeenAt { get; private set; }
    public DateTime? RevokedAt { get; private set; }
    public DateTime CreatedAt { get; private set; }

    public bool IsRevoked => RevokedAt.HasValue;

    public Device(
        Guid deviceId,
        Guid userId,
        string deviceName,
        DevicePlatform platform,
        bool pushEnabled = false)
    {
        if (deviceId == Guid.Empty) throw new ArgumentException("DeviceId cannot be empty.", nameof(deviceId));
        if (userId == Guid.Empty) throw new ArgumentException("UserId cannot be empty.", nameof(userId));
        if (string.IsNullOrWhiteSpace(deviceName)) throw new ArgumentException("DeviceName is required.", nameof(deviceName));

        DeviceId = deviceId;
        UserId = userId;
        DeviceName = deviceName.Trim();
        Platform = platform;
        PushEnabled = pushEnabled;
        CreatedAt = DateTime.UtcNow;
        LastSeenAt = CreatedAt;
    }

    public void Touch(string? updatedDeviceName = null, bool? pushEnabled = null)
    {
        if (IsRevoked) throw new InvalidOperationException("Revoked device cannot be updated.");

        if (!string.IsNullOrWhiteSpace(updatedDeviceName))
        {
            DeviceName = updatedDeviceName.Trim();
        }
        if (pushEnabled.HasValue)
        {
            PushEnabled = pushEnabled.Value;
        }
        LastSeenAt = DateTime.UtcNow;
    }

    public void Revoke()
    {
        if (!IsRevoked)
        {
            RevokedAt = DateTime.UtcNow;
        }
    }
}
