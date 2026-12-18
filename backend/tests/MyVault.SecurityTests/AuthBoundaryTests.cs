using MyVault.Application.Auth;
using MyVault.Domain.Entities;
using MyVault.Infrastructure.Repositories;

namespace MyVault.SecurityTests;

public sealed class AuthBoundaryTests
{
    [Fact]
    public async Task CrossAccount_DeviceRevocation_IsRejected()
    {
        var users = new InMemoryUserRepository();
        var devices = new InMemoryDeviceRepository();
        var audits = new InMemoryAuditRepository();

        var profile = new GetOrCreateProfileUseCase(users, audits);
        var register = new RegisterDeviceUseCase(users, devices, audits);
        var revoke = new RevokeDeviceUseCase(users, devices, audits);

        var alice = new AuthenticatedIdentity("sub-alice", "alice@example.com", "Alice", null, "c1");
        var bob = new AuthenticatedIdentity("sub-bob", "bob@example.com", "Bob", null, "c2");

        await profile.ExecuteAsync(alice);
        await profile.ExecuteAsync(bob);

        var aliceDeviceId = Guid.NewGuid();
        await register.ExecuteAsync(alice, new RegisterDeviceRequest(aliceDeviceId, "Alice iPhone", DevicePlatform.iOS, false));

        await Assert.ThrowsAsync<UnauthorizedAccessException>(() => revoke.ExecuteAsync(bob, aliceDeviceId));
    }

    [Fact]
    public async Task RevokedDevice_CannotBeReactivated()
    {
        var users = new InMemoryUserRepository();
        var devices = new InMemoryDeviceRepository();
        var audits = new InMemoryAuditRepository();

        var profile = new GetOrCreateProfileUseCase(users, audits);
        var register = new RegisterDeviceUseCase(users, devices, audits);
        var revoke = new RevokeDeviceUseCase(users, devices, audits);

        var alice = new AuthenticatedIdentity("sub-alice", "alice@example.com", "Alice", null, "c1");
        await profile.ExecuteAsync(alice);

        var deviceId = Guid.NewGuid();
        await register.ExecuteAsync(alice, new RegisterDeviceRequest(deviceId, "Alice iPhone", DevicePlatform.iOS, false));
        await revoke.ExecuteAsync(alice, deviceId);

        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            register.ExecuteAsync(alice, new RegisterDeviceRequest(deviceId, "Alice iPhone", DevicePlatform.iOS, true)));
    }

    [Fact]
    public async Task DeletedUser_CannotAccessProfile()
    {
        var users = new InMemoryUserRepository();
        var audits = new InMemoryAuditRepository();
        var profile = new GetOrCreateProfileUseCase(users, audits);

        var alice = new AuthenticatedIdentity("sub-alice", "alice@example.com", "Alice", null, "c1");
        var me = await profile.ExecuteAsync(alice);

        var userEntity = await users.GetByIdAsync(me.UserId);
        Assert.NotNull(userEntity);
        userEntity!.MarkDeleted();
        await users.UpdateAsync(userEntity);

        await Assert.ThrowsAsync<UnauthorizedAccessException>(() => profile.ExecuteAsync(alice));
    }
}
