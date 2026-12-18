using MyVault.Domain.Entities;

namespace MyVault.Application.Auth;

public sealed record AuthenticatedIdentity(
    string IdentitySubject,
    string Email,
    string? DisplayName,
    Guid? DeviceId,
    string? CorrelationId);

public sealed record MeResponse(
    Guid UserId,
    string Email,
    string? DisplayName,
    string PreferredTimeZone,
    string PreferredLocale,
    DateTime CreatedAt);

public sealed record RegisterDeviceRequest(
    Guid DeviceId,
    string DeviceName,
    DevicePlatform Platform,
    bool PushEnabled);

public sealed record DeviceResponse(
    Guid DeviceId,
    string DeviceName,
    string Platform,
    bool PushEnabled,
    DateTime? LastSeenAt,
    DateTime? RevokedAt,
    DateTime CreatedAt);
