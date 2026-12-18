using MyVault.Domain.Entities;

namespace MyVault.Application.Interfaces;

public interface INotificationSettingsRepository
{
    Task<NotificationPreference?> GetPreferenceByUserAsync(Guid userId, CancellationToken ct = default);
    Task UpsertPreferenceAsync(NotificationPreference pref, CancellationToken ct = default);
    Task<NotificationEndpoint?> GetEndpointByDeviceAsync(Guid userId, Guid deviceId, CancellationToken ct = default);
    Task UpsertEndpointAsync(NotificationEndpoint endpoint, CancellationToken ct = default);
}
