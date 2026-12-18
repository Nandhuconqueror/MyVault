namespace MyVault.Domain.Scheduling;

public static class RecurrenceCalculator
{
    public static DateTime? ComputeNextOccurrenceUtc(
        DateTime currentDueAtUtc,
        string ianaTimeZoneId,
        string? recurrenceRule)
    {
        if (string.IsNullOrWhiteSpace(recurrenceRule)
            || recurrenceRule.Equals("NONE", StringComparison.OrdinalIgnoreCase))
        {
            return null;
        }

        var tz = ResolveTimeZone(ianaTimeZoneId);
        var utc = DateTime.SpecifyKind(currentDueAtUtc, DateTimeKind.Utc);
        var local = TimeZoneInfo.ConvertTimeFromUtc(utc, tz);

        var nextLocal = recurrenceRule.Trim().ToUpperInvariant() switch
        {
            "DAILY" => local.AddDays(1),
            "WEEKLY" => local.AddDays(7),
            "MONTHLY" => local.AddMonths(1),
            "YEARLY" => local.AddYears(1),
            _ => throw new ArgumentException($"Unsupported recurrence rule: {recurrenceRule}")
        };

        // Handle DST invalid (spring-forward gap) or ambiguous (fall-back) local times safely
        if (tz.IsInvalidTime(nextLocal))
        {
            nextLocal = nextLocal.AddHours(1);
        }

        return TimeZoneInfo.ConvertTimeToUtc(DateTime.SpecifyKind(nextLocal, DateTimeKind.Unspecified), tz);
    }

    public static TimeZoneInfo ResolveTimeZone(string timeZoneId)
    {
        if (string.IsNullOrWhiteSpace(timeZoneId))
        {
            return TimeZoneInfo.Utc;
        }
        return TimeZoneInfo.FindSystemTimeZoneById(timeZoneId.Trim());
    }
}
