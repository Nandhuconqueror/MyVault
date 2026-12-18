using System.Net;
using System.Net.Http.Json;
using MyVault.Application.Auth;
using MyVault.Application.Settings;
using MyVault.Domain.Entities;

namespace MyVault.IntegrationTests;

public sealed class SettingsIntegrationTests : IClassFixture<MyVaultApiFactory>
{
    private readonly MyVaultApiFactory _factory;

    public SettingsIntegrationTests(MyVaultApiFactory factory)
    {
        _factory = factory;
    }

    private HttpClient CreateClientAs(string sub)
    {
        var client = _factory.CreateClient();
        client.DefaultRequestHeaders.Add("X-Test-Sub", sub);
        client.DefaultRequestHeaders.Add("X-Test-Email", $"{sub}@example.com");
        return client;
    }

    [Fact]
    public async Task NotificationPreferencesAndEndpoints_WorkWithAccountIsolation()
    {
        var alice = CreateClientAs("settings-alice");
        var bob = CreateClientAs("settings-bob");

        Assert.Equal(HttpStatusCode.OK, (await alice.GetAsync("/api/v1/me")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await bob.GetAsync("/api/v1/me")).StatusCode);

        // Default preferences
        var prefs = await alice.GetFromJsonAsync<NotificationPreferenceResponse>("/api/v1/settings/notifications");
        Assert.NotNull(prefs);
        Assert.True(prefs!.PaymentRemindersEnabled);

        // Update preferences
        var updateRes = await alice.PutAsJsonAsync("/api/v1/settings/notifications", new UpdateNotificationPreferenceRequest(
            false,
            true,
            new TimeOnly(22, 0),
            new TimeOnly(7, 0),
            "Asia/Kolkata"));
        Assert.Equal(HttpStatusCode.OK, updateRes.StatusCode);
        var updated = await updateRes.Content.ReadFromJsonAsync<NotificationPreferenceResponse>();
        Assert.False(updated!.PaymentRemindersEnabled);
        Assert.Equal("Asia/Kolkata", updated.TimeZoneId);

        // Register device and push endpoint
        var deviceId = Guid.NewGuid();
        Assert.Equal(HttpStatusCode.OK, (await alice.PostAsJsonAsync("/api/v1/devices", new RegisterDeviceRequest(deviceId, "Pixel", DevicePlatform.Android, true))).StatusCode);

        var epReq = new RegisterPushEndpointRequest(deviceId, "FCM", Convert.ToBase64String("cipher-fcm-token"u8.ToArray()), true);
        Assert.Equal(HttpStatusCode.NoContent, (await alice.PutAsJsonAsync("/api/v1/notification-endpoints", epReq)).StatusCode);

        // Bob cannot register push endpoint on Alice's device
        Assert.Equal(HttpStatusCode.Forbidden, (await bob.PutAsJsonAsync("/api/v1/notification-endpoints", epReq)).StatusCode);
    }
}
