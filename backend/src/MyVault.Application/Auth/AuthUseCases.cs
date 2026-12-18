using MyVault.Application.Interfaces;
using MyVault.Domain.Entities;

namespace MyVault.Application.Auth;

public sealed class GetOrCreateProfileUseCase(
    IUserRepository users,
    IAuditRepository audits)
{
    public async Task<MeResponse> ExecuteAsync(AuthenticatedIdentity identity, CancellationToken ct = default)
    {
        var user = await users.GetBySubjectAsync(identity.IdentitySubject, ct);
        if (user is null)
        {
            user = new User(
                Guid.NewGuid(),
                identity.IdentitySubject,
                identity.Email,
                identity.DisplayName);

            await users.AddAsync(user, ct);
            await audits.AddAsync(
                new AuditEvent(user.UserId, "AccountCreated", identity.DeviceId, user.UserId, identity.CorrelationId),
                ct);
        }

        if (user.IsDeleted)
        {
            throw new UnauthorizedAccessException("Account is deleted.");
        }

        return new MeResponse(
            user.UserId,
            user.Email,
            user.DisplayName,
            user.PreferredTimeZone,
            user.PreferredLocale,
            user.CreatedAt);
    }
}

public sealed class RegisterDeviceUseCase(
    IUserRepository users,
    IDeviceRepository devices,
    IAuditRepository audits)
{
    public async Task<DeviceResponse> ExecuteAsync(
        AuthenticatedIdentity identity,
        RegisterDeviceRequest request,
        CancellationToken ct = default)
    {
        var user = await users.GetBySubjectAsync(identity.IdentitySubject, ct)
            ?? throw new UnauthorizedAccessException("Authenticated user profile not found.");

        if (user.IsDeleted)
        {
            throw new UnauthorizedAccessException("Account is deleted.");
        }

        var existing = await devices.GetByIdAsync(request.DeviceId, ct);
        if (existing is not null)
        {
            if (existing.UserId != user.UserId)
            {
                throw new UnauthorizedAccessException("Device belongs to another account.");
            }

            if (existing.IsRevoked)
            {
                throw new UnauthorizedAccessException("Device has been revoked and cannot be re-activated.");
            }

            existing.Touch(request.DeviceName, request.PushEnabled);
            await devices.UpdateAsync(existing, ct);
            return Map(existing);
        }

        var device = new Device(
            request.DeviceId,
            user.UserId,
            request.DeviceName,
            request.Platform,
            request.PushEnabled);

        await devices.AddAsync(device, ct);
        await audits.AddAsync(
            new AuditEvent(user.UserId, "DeviceRegistered", device.DeviceId, device.DeviceId, identity.CorrelationId),
            ct);

        return Map(device);
    }

    internal static DeviceResponse Map(Device d) => new(
        d.DeviceId,
        d.DeviceName,
        d.Platform.ToString(),
        d.PushEnabled,
        d.LastSeenAt,
        d.RevokedAt,
        d.CreatedAt);
}

public sealed class ListDevicesUseCase(
    IUserRepository users,
    IDeviceRepository devices)
{
    public async Task<IReadOnlyList<DeviceResponse>> ExecuteAsync(
        AuthenticatedIdentity identity,
        CancellationToken ct = default)
    {
        var user = await users.GetBySubjectAsync(identity.IdentitySubject, ct)
            ?? throw new UnauthorizedAccessException("Authenticated user profile not found.");

        var list = await devices.ListByUserAsync(user.UserId, ct);
        return list.Select(RegisterDeviceUseCase.Map).ToList();
    }
}

public sealed class RevokeDeviceUseCase(
    IUserRepository users,
    IDeviceRepository devices,
    IAuditRepository audits)
{
    public async Task ExecuteAsync(
        AuthenticatedIdentity identity,
        Guid deviceId,
        CancellationToken ct = default)
    {
        var user = await users.GetBySubjectAsync(identity.IdentitySubject, ct)
            ?? throw new UnauthorizedAccessException("Authenticated user profile not found.");

        var device = await devices.GetByIdAsync(deviceId, ct)
            ?? throw new KeyNotFoundException("Device not found.");

        if (device.UserId != user.UserId)
        {
            throw new UnauthorizedAccessException("Cannot revoke another user's device.");
        }

        if (!device.IsRevoked)
        {
            device.Revoke();
            await devices.UpdateAsync(device, ct);
            await audits.AddAsync(
                new AuditEvent(user.UserId, "DeviceRevoked", identity.DeviceId, device.DeviceId, identity.CorrelationId),
                ct);
        }
    }
}
