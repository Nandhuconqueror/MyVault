using System.Collections.Concurrent;
using MyVault.Application.Interfaces;
using MyVault.Domain.Entities;

namespace MyVault.Infrastructure.Repositories;

public sealed class InMemoryUserRepository : IUserRepository
{
    private readonly ConcurrentDictionary<Guid, User> _byId = new();
    private readonly ConcurrentDictionary<string, Guid> _bySubject = new(StringComparer.Ordinal);

    public Task<User?> GetByIdAsync(Guid userId, CancellationToken ct = default)
        => Task.FromResult(_byId.TryGetValue(userId, out var user) ? user : null);

    public Task<User?> GetBySubjectAsync(string identitySubject, CancellationToken ct = default)
    {
        if (_bySubject.TryGetValue(identitySubject, out var userId) && _byId.TryGetValue(userId, out var user))
        {
            return Task.FromResult<User?>(user);
        }
        return Task.FromResult<User?>(null);
    }

    public Task AddAsync(User user, CancellationToken ct = default)
    {
        if (!_bySubject.TryAdd(user.IdentitySubject, user.UserId))
        {
            throw new InvalidOperationException("Duplicate IdentitySubject.");
        }
        _byId[user.UserId] = user;
        return Task.CompletedTask;
    }

    public Task UpdateAsync(User user, CancellationToken ct = default)
    {
        _byId[user.UserId] = user;
        return Task.CompletedTask;
    }
}

public sealed class InMemoryDeviceRepository : IDeviceRepository
{
    private readonly ConcurrentDictionary<Guid, Device> _devices = new();

    public Task<Device?> GetByIdAsync(Guid deviceId, CancellationToken ct = default)
        => Task.FromResult(_devices.TryGetValue(deviceId, out var device) ? device : null);

    public Task<IReadOnlyList<Device>> ListByUserAsync(Guid userId, CancellationToken ct = default)
    {
        IReadOnlyList<Device> result = _devices.Values
            .Where(d => d.UserId == userId)
            .OrderByDescending(d => d.CreatedAt)
            .ToList();
        return Task.FromResult(result);
    }

    public Task AddAsync(Device device, CancellationToken ct = default)
    {
        if (!_devices.TryAdd(device.DeviceId, device))
        {
            throw new InvalidOperationException("Duplicate DeviceId.");
        }
        return Task.CompletedTask;
    }

    public Task UpdateAsync(Device device, CancellationToken ct = default)
    {
        _devices[device.DeviceId] = device;
        return Task.CompletedTask;
    }
}

public sealed class InMemoryAuditRepository : IAuditRepository
{
    private readonly ConcurrentQueue<AuditEvent> _events = new();

    public Task AddAsync(AuditEvent auditEvent, CancellationToken ct = default)
    {
        _events.Enqueue(auditEvent);
        return Task.CompletedTask;
    }

    public Task<IReadOnlyList<AuditEvent>> ListByUserAsync(Guid userId, CancellationToken ct = default)
    {
        IReadOnlyList<AuditEvent> result = _events
            .Where(e => e.UserId == userId)
            .OrderByDescending(e => e.CreatedAt)
            .ToList();
        return Task.FromResult(result);
    }
}
