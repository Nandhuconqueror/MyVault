namespace MyVault.Domain.Entities;

public sealed class AuditEvent
{
    public Guid AuditEventId { get; private set; }
    public Guid UserId { get; private set; }
    public Guid? DeviceId { get; private set; }
    public string EventType { get; private set; }
    public Guid? TargetId { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public string? CorrelationId { get; private set; }

    public AuditEvent(
        Guid userId,
        string eventType,
        Guid? deviceId = null,
        Guid? targetId = null,
        string? correlationId = null)
    {
        if (userId == Guid.Empty) throw new ArgumentException("UserId cannot be empty.", nameof(userId));
        if (string.IsNullOrWhiteSpace(eventType)) throw new ArgumentException("EventType is required.", nameof(eventType));

        AuditEventId = Guid.NewGuid();
        UserId = userId;
        DeviceId = deviceId;
        EventType = eventType.Trim();
        TargetId = targetId;
        CreatedAt = DateTime.UtcNow;
        CorrelationId = string.IsNullOrWhiteSpace(correlationId) ? null : correlationId.Trim();
    }
}
