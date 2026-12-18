using MyVault.Application.Auth;
using MyVault.Application.Interfaces;
using MyVault.Domain.Entities;

namespace MyVault.Application.Calendar;

public sealed record CreateCalendarEventRequest(
    Guid? CalendarEventId,
    string TitleCiphertextBase64,
    string? NotesCiphertextBase64,
    CalendarEventType EventType,
    DateOnly EventDate,
    string TimeZoneId,
    string? RecurrenceRule,
    string? ReminderOffsetsJson);

public sealed record CalendarEventResponse(
    Guid CalendarEventId,
    string TitleCiphertextBase64,
    string? NotesCiphertextBase64,
    string EventType,
    DateOnly EventDate,
    string TimeZoneId,
    string? RecurrenceRule,
    string? ReminderOffsetsJson,
    DateTime CreatedAt,
    DateTime UpdatedAt);

public sealed class CalendarEventUseCases(
    IUserRepository users,
    ICalendarEventRepository eventsRepo,
    IAuditRepository audits)
{
    private async Task<User> RequireActiveUserAsync(AuthenticatedIdentity identity, CancellationToken ct)
    {
        var user = await users.GetBySubjectAsync(identity.IdentitySubject, ct)
            ?? throw new UnauthorizedAccessException("Authenticated user profile not found.");
        if (user.IsDeleted) throw new UnauthorizedAccessException("Account is deleted.");
        return user;
    }

    public async Task<CalendarEventResponse> CreateAsync(AuthenticatedIdentity identity, CreateCalendarEventRequest req, CancellationToken ct = default)
    {
        var user = await RequireActiveUserAsync(identity, ct);
        var ev = new CalendarEvent(
            req.CalendarEventId ?? Guid.NewGuid(),
            user.UserId,
            Convert.FromBase64String(req.TitleCiphertextBase64),
            string.IsNullOrEmpty(req.NotesCiphertextBase64) ? null : Convert.FromBase64String(req.NotesCiphertextBase64),
            req.EventType,
            req.EventDate,
            req.TimeZoneId,
            req.RecurrenceRule,
            req.ReminderOffsetsJson);

        await eventsRepo.AddAsync(ev, ct);
        await audits.AddAsync(new AuditEvent(user.UserId, "CalendarEventCreated", identity.DeviceId, ev.CalendarEventId, identity.CorrelationId), ct);
        return Map(ev);
    }

    public async Task<IReadOnlyList<CalendarEventResponse>> ListAsync(AuthenticatedIdentity identity, CancellationToken ct = default)
    {
        var user = await RequireActiveUserAsync(identity, ct);
        var list = await eventsRepo.ListByUserAsync(user.UserId, ct);
        return list.Select(Map).ToList();
    }

    public async Task<CalendarEventResponse> UpdateAsync(AuthenticatedIdentity identity, Guid calendarEventId, CreateCalendarEventRequest req, CancellationToken ct = default)
    {
        var user = await RequireActiveUserAsync(identity, ct);
        var ev = await eventsRepo.GetByIdAsync(calendarEventId, ct) ?? throw new KeyNotFoundException("Calendar event not found.");
        if (ev.UserId != user.UserId) throw new UnauthorizedAccessException("Access denied.");

        ev.Update(
            Convert.FromBase64String(req.TitleCiphertextBase64),
            string.IsNullOrEmpty(req.NotesCiphertextBase64) ? null : Convert.FromBase64String(req.NotesCiphertextBase64),
            req.EventType,
            req.EventDate,
            req.TimeZoneId,
            req.RecurrenceRule,
            req.ReminderOffsetsJson);

        await eventsRepo.UpdateAsync(ev, ct);
        return Map(ev);
    }

    public async Task DeleteAsync(AuthenticatedIdentity identity, Guid calendarEventId, CancellationToken ct = default)
    {
        var user = await RequireActiveUserAsync(identity, ct);
        var ev = await eventsRepo.GetByIdAsync(calendarEventId, ct) ?? throw new KeyNotFoundException("Calendar event not found.");
        if (ev.UserId != user.UserId) throw new UnauthorizedAccessException("Access denied.");

        ev.MarkDeleted();
        await eventsRepo.UpdateAsync(ev, ct);
    }

    private static CalendarEventResponse Map(CalendarEvent e) => new(
        e.CalendarEventId,
        Convert.ToBase64String(e.TitleCiphertext),
        e.NotesCiphertext is null ? null : Convert.ToBase64String(e.NotesCiphertext),
        e.EventType.ToString(),
        e.EventDate,
        e.TimeZoneId,
        e.RecurrenceRule,
        e.ReminderOffsetsJson,
        e.CreatedAt,
        e.UpdatedAt);
}
