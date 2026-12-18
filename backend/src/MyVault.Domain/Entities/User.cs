namespace MyVault.Domain.Entities;

public enum DevicePlatform
{
    iOS = 1,
    Android = 2
}

public sealed class User
{
    public Guid UserId { get; private set; }
    public string IdentitySubject { get; private set; }
    public string Email { get; private set; }
    public string? DisplayName { get; private set; }
    public string PreferredTimeZone { get; private set; }
    public string PreferredLocale { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public DateTime UpdatedAt { get; private set; }
    public bool IsDeleted { get; private set; }

    public User(
        Guid userId,
        string identitySubject,
        string email,
        string? displayName = null,
        string preferredTimeZone = "UTC",
        string preferredLocale = "en-US")
    {
        if (userId == Guid.Empty) throw new ArgumentException("UserId cannot be empty.", nameof(userId));
        if (string.IsNullOrWhiteSpace(identitySubject)) throw new ArgumentException("IdentitySubject is required.", nameof(identitySubject));
        if (string.IsNullOrWhiteSpace(email)) throw new ArgumentException("Email is required.", nameof(email));

        UserId = userId;
        IdentitySubject = identitySubject.Trim();
        Email = email.Trim();
        DisplayName = string.IsNullOrWhiteSpace(displayName) ? null : displayName.Trim();
        PreferredTimeZone = string.IsNullOrWhiteSpace(preferredTimeZone) ? "UTC" : preferredTimeZone.Trim();
        PreferredLocale = string.IsNullOrWhiteSpace(preferredLocale) ? "en-US" : preferredLocale.Trim();
        CreatedAt = DateTime.UtcNow;
        UpdatedAt = CreatedAt;
        IsDeleted = false;
    }

    public void UpdateProfile(string? displayName, string? preferredTimeZone, string? preferredLocale)
    {
        if (IsDeleted) throw new InvalidOperationException("Cannot update a deleted user.");

        if (displayName is not null)
        {
            DisplayName = string.IsNullOrWhiteSpace(displayName) ? null : displayName.Trim();
        }
        if (!string.IsNullOrWhiteSpace(preferredTimeZone))
        {
            PreferredTimeZone = preferredTimeZone.Trim();
        }
        if (!string.IsNullOrWhiteSpace(preferredLocale))
        {
            PreferredLocale = preferredLocale.Trim();
        }
        UpdatedAt = DateTime.UtcNow;
    }

    public void MarkDeleted()
    {
        IsDeleted = true;
        UpdatedAt = DateTime.UtcNow;
    }
}
