using Microsoft.EntityFrameworkCore;
using MyVault.Application.Interfaces;
using MyVault.Domain.Entities;

namespace MyVault.Infrastructure.Persistence;

public sealed class EfCalendarEventRepository(MyVaultDbContext db) : ICalendarEventRepository
{
    public Task<CalendarEvent?> GetByIdAsync(Guid calendarEventId, CancellationToken ct = default)
        => db.CalendarEvents.FirstOrDefaultAsync(x => x.CalendarEventId == calendarEventId, ct);

    public async Task<IReadOnlyList<CalendarEvent>> ListByUserAsync(Guid userId, CancellationToken ct = default)
        => await db.CalendarEvents
            .Where(x => x.UserId == userId && x.DeletedAt == null)
            .OrderBy(x => x.EventDate)
            .ToListAsync(ct);

    public async Task AddAsync(CalendarEvent ev, CancellationToken ct = default)
    {
        await db.CalendarEvents.AddAsync(ev, ct);
        await db.SaveChangesAsync(ct);
    }

    public async Task UpdateAsync(CalendarEvent ev, CancellationToken ct = default)
    {
        db.CalendarEvents.Update(ev);
        await db.SaveChangesAsync(ct);
    }
}
