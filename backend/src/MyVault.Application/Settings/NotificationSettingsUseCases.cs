using MyVault.Application.Auth;
using MyVault.Application.Interfaces;
using MyVault.Domain.Entities;

namespace MyVault.Application.Settings;

public sealed record NotificationPreferenceResponse(
    bool PaymentRemindersEnabled,
    bool CalendarRemindersEnabled,
    TimeOnly? QuietHoursStart,
    TimeOnly? QuietHoursEnd,
    string TimeZoneId,
    DateTime UpdatedAt);

public sealed record UpdateNotificationPreferenceRequest(
    bool PaymentRemindersEnabled,
    bool CalendarRemindersEnabled,
    TimeOnly? QuietHoursStart,
    TimeOnly? QuietHoursEnd,
    string TimeZoneId);

public sealed record RegisterPushEndpointRequest(
    Guid DeviceId,
    string Provider,
    string TokenCiphertextBase64,
    bool IsEnabled);

public sealed class NotificationSettingsUseCases(
    IUserRepository users,
    IDeviceRepository devices,
    INotificationSettingsRepository repo)
{
    private async Task<User> RequireActiveUserAsync(AuthenticatedIdentity identity, CancellationToken ct)
    {
        var user = await users.GetBySubjectAsync(identity.IdentitySubject, ct)
            ?? throw new UnauthorizedAccessException("Authenticated user profile not found.");
        if (user.IsDeleted) throw new UnauthorizedAccessException("Account is deleted.");
        return user;
    }

    public async Task<NotificationPreferenceResponse> GetPreferencesAsync(AuthenticatedIdentity identity, CancellationToken ct = default)
    {
        var user = await RequireActiveUserAsync(identity, ct);
        var pref = await repo.GetPreferenceByUserAsync(user.UserId, ct);
        if (pref is null)
        {
            pref = new NotificationPreference(user.UserId, user.PreferredTimeZone);
            await repo.UpsertPreferenceAsync(pref, ct);
        }
        return Map(pref);
    }

    public async Task<NotificationPreferenceResponse> UpdatePreferencesAsync(
        AuthenticatedIdentity identity,
        UpdateNotificationPreferenceRequest req,
        CancellationToken ct = default)
    {
        var user = await RequireActiveUserAsync(identity, ct);
        var pref = await repo.GetPreferenceByUserAsync(user.UserId, ct)
            ?? new NotificationPreference(user.UserId, req.TimeZoneId);

        pref.Update(
            req.PaymentRemindersEnabled,
            req.CalendarRemindersEnabled,
            req.QuietHoursStart,
            req.QuietHoursEnd,
            req.TimeZoneId);

        await repo.UpsertPreferenceAsync(pref, ct);
        return Map(pref);
    }

    public async Task RegisterEndpointAsync(
        AuthenticatedIdentity identity,
        RegisterPushEndpointRequest req,
        CancellationToken ct = default)
    {
        var user = await RequireActiveUserAsync(identity, ct);
        var device = await devices.GetByIdAsync(req.DeviceId, ct)
            ?? throw new KeyNotFoundException("Device not found.");
        if (device.UserId != user.UserId) throw new UnauthorizedAccessException("Device belongs to another account.");

        var cipherBytes = Convert.FromBase64String(req.TokenCiphertextBase64);
        var existing = await repo.GetEndpointByDeviceAsync(user.UserId, req.DeviceId, ct);
        if (existing is null)
        {
            await repo.UpsertEndpointAsync(
                new NotificationEndpoint(user.UserId, req.DeviceId, req.Provider, cipherBytes, req.IsEnabled),
                ct);
        }
        else
        {
            existing.UpdateToken(cipherBytes, req.IsEnabled);
            await repo.UpsertEndpointAsync(existing, ct);
        }
    }

    private static NotificationPreferenceResponse Map(NotificationPreference p) => new(
        p.PaymentRemindersEnabled,
        p.CalendarRemindersEnabled,
        p.QuietHoursStart,
        p.QuietHoursEnd,
        p.TimeZoneId,
        p.UpdatedAt);
}
