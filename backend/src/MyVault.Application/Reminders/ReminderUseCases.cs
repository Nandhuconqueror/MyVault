using MyVault.Application.Auth;
using MyVault.Application.Interfaces;
using MyVault.Domain.Entities;

namespace MyVault.Application.Reminders;

public sealed class ReminderUseCases(
    IUserRepository users,
    IReminderRepository reminders,
    IAuditRepository audits)
{
    private async Task<User> RequireActiveUserAsync(AuthenticatedIdentity identity, CancellationToken ct)
    {
        var user = await users.GetBySubjectAsync(identity.IdentitySubject, ct)
            ?? throw new UnauthorizedAccessException("Authenticated user profile not found.");
        if (user.IsDeleted) throw new UnauthorizedAccessException("Account is deleted.");
        return user;
    }

    public async Task<ReminderResponse> CreateAsync(AuthenticatedIdentity identity, CreateReminderRequest req, CancellationToken ct = default)
    {
        var user = await RequireActiveUserAsync(identity, ct);
        var reminder = new Reminder(
            req.ReminderId ?? Guid.NewGuid(),
            user.UserId,
            Convert.FromBase64String(req.TitleCiphertextBase64),
            string.IsNullOrEmpty(req.AmountCiphertextBase64) ? null : Convert.FromBase64String(req.AmountCiphertextBase64),
            req.DueAtUtc,
            req.TimeZoneId,
            req.RecurrenceRule,
            req.ReminderOffsetsJson);

        await reminders.AddAsync(reminder, ct);
        await audits.AddAsync(new AuditEvent(user.UserId, "ReminderCreated", identity.DeviceId, reminder.ReminderId, identity.CorrelationId), ct);
        return Map(reminder);
    }

    public async Task<IReadOnlyList<ReminderResponse>> ListAsync(AuthenticatedIdentity identity, CancellationToken ct = default)
    {
        var user = await RequireActiveUserAsync(identity, ct);
        var list = await reminders.ListByUserAsync(user.UserId, ct);
        return list.Select(Map).ToList();
    }

    public async Task<ReminderResponse> UpdateAsync(AuthenticatedIdentity identity, Guid reminderId, UpdateReminderRequest req, CancellationToken ct = default)
    {
        var user = await RequireActiveUserAsync(identity, ct);
        var reminder = await reminders.GetByIdAsync(reminderId, ct) ?? throw new KeyNotFoundException("Reminder not found.");
        if (reminder.UserId != user.UserId) throw new UnauthorizedAccessException("Access denied.");

        reminder.Update(
            Convert.FromBase64String(req.TitleCiphertextBase64),
            string.IsNullOrEmpty(req.AmountCiphertextBase64) ? null : Convert.FromBase64String(req.AmountCiphertextBase64),
            req.DueAtUtc,
            req.TimeZoneId,
            req.RecurrenceRule,
            req.ReminderOffsetsJson);

        await reminders.UpdateAsync(reminder, ct);
        return Map(reminder);
    }

    public async Task<ReminderResponse> CompleteAsync(AuthenticatedIdentity identity, Guid reminderId, CancellationToken ct = default)
    {
        var user = await RequireActiveUserAsync(identity, ct);
        var reminder = await reminders.GetByIdAsync(reminderId, ct) ?? throw new KeyNotFoundException("Reminder not found.");
        if (reminder.UserId != user.UserId) throw new UnauthorizedAccessException("Access denied.");

        reminder.Complete();
        await reminders.UpdateAsync(reminder, ct);
        return Map(reminder);
    }

    public async Task<ReminderResponse> SnoozeAsync(AuthenticatedIdentity identity, Guid reminderId, SnoozeReminderRequest req, CancellationToken ct = default)
    {
        var user = await RequireActiveUserAsync(identity, ct);
        var reminder = await reminders.GetByIdAsync(reminderId, ct) ?? throw new KeyNotFoundException("Reminder not found.");
        if (reminder.UserId != user.UserId) throw new UnauthorizedAccessException("Access denied.");

        reminder.Snooze(req.SnoozeUntilUtc);
        await reminders.UpdateAsync(reminder, ct);
        return Map(reminder);
    }

    public async Task DeleteAsync(AuthenticatedIdentity identity, Guid reminderId, CancellationToken ct = default)
    {
        var user = await RequireActiveUserAsync(identity, ct);
        var reminder = await reminders.GetByIdAsync(reminderId, ct) ?? throw new KeyNotFoundException("Reminder not found.");
        if (reminder.UserId != user.UserId) throw new UnauthorizedAccessException("Access denied.");

        reminder.MarkDeleted();
        await reminders.UpdateAsync(reminder, ct);
    }

    internal static ReminderResponse Map(Reminder r) => new(
        r.ReminderId,
        Convert.ToBase64String(r.TitleCiphertext),
        r.AmountCiphertext is null ? null : Convert.ToBase64String(r.AmountCiphertext),
        r.DueAtUtc,
        r.TimeZoneId,
        r.RecurrenceRule,
        r.ReminderOffsetsJson,
        r.Status.ToString(),
        r.NextFireAtUtc,
        r.CreatedAt,
        r.UpdatedAt);
}
