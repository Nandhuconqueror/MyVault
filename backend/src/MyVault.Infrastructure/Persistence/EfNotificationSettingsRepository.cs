using Microsoft.EntityFrameworkCore;
using MyVault.Application.Interfaces;
using MyVault.Domain.Entities;

namespace MyVault.Infrastructure.Persistence;

public sealed class EfNotificationSettingsRepository(MyVaultDbContext db) : INotificationSettingsRepository
{
    public Task<NotificationPreference?> GetPreferenceByUserAsync(Guid userId, CancellationToken ct = default)
        => db.NotificationPreferences.FirstOrDefaultAsync(x => x.UserId == userId, ct);

    public async Task UpsertPreferenceAsync(NotificationPreference pref, CancellationToken ct = default)
    {
        var exists = await db.NotificationPreferences.AnyAsync(x => x.NotificationPreferenceId == pref.NotificationPreferenceId, ct);
        if (!exists) await db.NotificationPreferences.AddAsync(pref, ct);
        else db.NotificationPreferences.Update(pref);
        await db.SaveChangesAsync(ct);
    }

    public Task<NotificationEndpoint?> GetEndpointByDeviceAsync(Guid userId, Guid deviceId, CancellationToken ct = default)
        => db.NotificationEndpoints.FirstOrDefaultAsync(x => x.UserId == userId && x.DeviceId == deviceId, ct);

    public async Task UpsertEndpointAsync(NotificationEndpoint endpoint, CancellationToken ct = default)
    {
        var exists = await db.NotificationEndpoints.AnyAsync(x => x.NotificationEndpointId == endpoint.NotificationEndpointId, ct);
        if (!exists) await db.NotificationEndpoints.AddAsync(endpoint, ct);
        else db.NotificationEndpoints.Update(endpoint);
        await db.SaveChangesAsync(ct);
    }
}
