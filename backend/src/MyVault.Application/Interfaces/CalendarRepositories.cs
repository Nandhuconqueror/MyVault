using MyVault.Domain.Entities;

namespace MyVault.Application.Interfaces;

public interface ICalendarEventRepository
{
    Task<CalendarEvent?> GetByIdAsync(Guid calendarEventId, CancellationToken ct = default);
    Task<IReadOnlyList<CalendarEvent>> ListByUserAsync(Guid userId, CancellationToken ct = default);
    Task AddAsync(CalendarEvent ev, CancellationToken ct = default);
    Task UpdateAsync(CalendarEvent ev, CancellationToken ct = default);
}
