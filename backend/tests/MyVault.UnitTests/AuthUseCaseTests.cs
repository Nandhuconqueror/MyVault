using MyVault.Application.Auth;
using MyVault.Domain.Entities;
using MyVault.Infrastructure.Repositories;

namespace MyVault.UnitTests;

public sealed class AuthUseCaseTests
{
    private static (
        InMemoryUserRepository Users,
        InMemoryDeviceRepository Devices,
        InMemoryAuditRepository Audits) CreateStores() => (new(), new(), new());

    [Fact]
    public async Task GetOrCreateProfile_CreatesUserOnceAndLogsAudit()
    {
        var (users, _, audits) = CreateStores();
        var useCase = new GetOrCreateProfileUseCase(users, audits);
        var identity = new AuthenticatedIdentity("sub-123", "alice@example.com", "Alice", null, "corr-1");

        var first = await useCase.ExecuteAsync(identity);
        var second = await useCase.ExecuteAsync(identity);

        Assert.Equal(first.UserId, second.UserId);
        Assert.Equal("alice@example.com", first.Email);

        var auditList = await audits.ListByUserAsync(first.UserId);
        Assert.Single(auditList);
        Assert.Equal("AccountCreated", auditList[0].EventType);
    }

    [Fact]
    public async Task RegisterAndRevokeDevice_WorksWithinAccount()
    {
        var (users, devices, audits) = CreateStores();
        var profileUseCase = new GetOrCreateProfileUseCase(users, audits);
        var registerUseCase = new RegisterDeviceUseCase(users, devices, audits);
        var listUseCase = new ListDevicesUseCase(users, devices);
        var revokeUseCase = new RevokeDeviceUseCase(users, devices, audits);

        var identity = new AuthenticatedIdentity("sub-123", "alice@example.com", "Alice", null, "corr-2");
        var me = await profileUseCase.ExecuteAsync(identity);

        var deviceId = Guid.NewGuid();
        var registered = await registerUseCase.ExecuteAsync(
            identity,
            new RegisterDeviceRequest(deviceId, "Pixel 9", DevicePlatform.Android, true));

        Assert.Equal(deviceId, registered.DeviceId);
        Assert.Null(registered.RevokedAt);

        var list = await listUseCase.ExecuteAsync(identity);
        Assert.Single(list);

        await revokeUseCase.ExecuteAsync(identity, deviceId);

        var afterRevoke = await listUseCase.ExecuteAsync(identity);
        Assert.NotNull(afterRevoke[0].RevokedAt);

        var auditList = await audits.ListByUserAsync(me.UserId);
        Assert.Contains(auditList, e => e.EventType == "DeviceRegistered");
        Assert.Contains(auditList, e => e.EventType == "DeviceRevoked");
    }
}
