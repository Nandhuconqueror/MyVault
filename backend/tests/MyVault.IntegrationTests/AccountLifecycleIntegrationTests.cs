using System.Net;
using System.Net.Http.Json;
using MyVault.Application.Auth;
using MyVault.Application.Sync;
using MyVault.Application.Vault;
using MyVault.Domain.Entities;

namespace MyVault.IntegrationTests;

public sealed class AccountLifecycleIntegrationTests : IClassFixture<MyVaultApiFactory>
{
    private readonly MyVaultApiFactory _factory;

    public AccountLifecycleIntegrationTests(MyVaultApiFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task WrappedKey_Export_And_DeleteAccount_LifecycleWorks()
    {
        var client = _factory.CreateClient();
        client.DefaultRequestHeaders.Add("X-Test-Sub", "lifecycle-user");
        client.DefaultRequestHeaders.Add("X-Test-Email", "lifecycle@example.com");

        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/v1/me")).StatusCode);

        // Register device + store wrapped key + create item
        var deviceId = Guid.NewGuid();
        Assert.Equal(HttpStatusCode.OK, (await client.PostAsJsonAsync("/api/v1/devices", new RegisterDeviceRequest(deviceId, "Phone", DevicePlatform.Android, false))).StatusCode);

        var wrapRes = await client.PostAsJsonAsync("/api/v1/vault/wrapped-keys", new StoreWrappedKeyRequest(
            null,
            deviceId,
            1,
            Convert.ToBase64String("wrapped-dek-bytes"u8.ToArray()),
            "PBKDF2-SHA256+AES-256-GCM"));
        Assert.Equal(HttpStatusCode.OK, wrapRes.StatusCode);

        var itemRes = await client.PostAsJsonAsync("/api/v1/vault/items", new CreateVaultItemRequest(
            null,
            VaultItemType.Card,
            "CreditCard",
            "My Card",
            Convert.ToBase64String("cipher"u8.ToArray()),
            Convert.ToBase64String(new byte[12]),
            Convert.ToBase64String(new byte[16]),
            "AES-256-GCM",
            1,
            1,
            "•••• 1234",
            "1234",
            null));
        Assert.Equal(HttpStatusCode.Created, itemRes.StatusCode);

        // Export account data
        var exportRes = await client.PostAsync("/api/v1/account/export", null);
        Assert.Equal(HttpStatusCode.OK, exportRes.StatusCode);
        var exported = await exportRes.Content.ReadFromJsonAsync<AccountExportResponse>();
        Assert.NotNull(exported);
        Assert.Single(exported!.VaultItems);
        Assert.Single(exported.WrappedKeys);

        // Delete account -> subsequent requests return 403 Forbidden
        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync("/api/v1/account")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await client.GetAsync("/api/v1/me")).StatusCode);
    }
}
