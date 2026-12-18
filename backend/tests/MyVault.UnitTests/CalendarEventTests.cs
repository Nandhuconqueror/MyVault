using Microsoft.EntityFrameworkCore;
using MyVault.Application.Auth;
using MyVault.Application.Calendar;
using MyVault.Domain.Entities;
using MyVault.Infrastructure.Persistence;

namespace MyVault.UnitTests;

public sealed class CalendarEventTests
{
    [Fact]
    public async Task CreateListDeleteCalendarEvent_EnforcesUserScope()
    {
        var options = new DbContextOptionsBuilder<MyVaultDbContext>()
            .UseInMemoryDatabase($"CalTest_{Guid.NewGuid():N}")
            .Options;

        await using var db = new MyVaultDbContext(options);
        var users = new EfUserRepository(db);
        var events = new EfCalendarEventRepository(db);
        var audits = new EfAuditRepository(db);

        var profile = new GetOrCreateProfileUseCase(users, audits);
        var cal = new CalendarEventUseCases(users, events, audits);

        var alice = new AuthenticatedIdentity("sub-alice", "alice@example.com", "Alice", null, "c1");
        var bob = new AuthenticatedIdentity("sub-bob", "bob@example.com", "Bob", null, "c2");
        await profile.ExecuteAsync(alice);
        await profile.ExecuteAsync(bob);

        var created = await cal.CreateAsync(alice, new CreateCalendarEventRequest(
            null,
            Convert.ToBase64String("encrypted-bday"u8.ToArray()),
            null,
            CalendarEventType.Birthday,
            new DateOnly(1990, 5, 12),
            "Asia/Kolkata",
            "YEARLY",
            "[1440]"));

        Assert.Single(await cal.ListAsync(alice));
        Assert.Empty(await cal.ListAsync(bob));
        await Assert.ThrowsAsync<UnauthorizedAccessException>(() => cal.DeleteAsync(bob, created.CalendarEventId));

        await cal.DeleteAsync(alice, created.CalendarEventId);
        Assert.Empty(await cal.ListAsync(alice));
    }
}
