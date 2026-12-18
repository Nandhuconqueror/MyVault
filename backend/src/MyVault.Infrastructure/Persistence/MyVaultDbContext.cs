using Microsoft.EntityFrameworkCore;
using MyVault.Domain.Entities;

namespace MyVault.Infrastructure.Persistence;

public sealed class MyVaultDbContext(DbContextOptions<MyVaultDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Device> Devices => Set<Device>();
    public DbSet<VaultItem> VaultItems => Set<VaultItem>();
    public DbSet<Attachment> Attachments => Set<Attachment>();
    public DbSet<AuditEvent> AuditEvents => Set<AuditEvent>();
    public DbSet<Reminder> Reminders => Set<Reminder>();
    public DbSet<ReminderDelivery> ReminderDeliveries => Set<ReminderDelivery>();
    public DbSet<CalendarEvent> CalendarEvents => Set<CalendarEvent>();
    public DbSet<NotificationPreference> NotificationPreferences => Set<NotificationPreference>();
    public DbSet<NotificationEndpoint> NotificationEndpoints => Set<NotificationEndpoint>();
    public DbSet<WrappedVaultKey> WrappedVaultKeys => Set<WrappedVaultKey>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(b =>
        {
            b.ToTable("Users");
            b.HasKey(x => x.UserId);
            b.Property(x => x.IdentitySubject).HasMaxLength(200).IsRequired();
            b.HasIndex(x => x.IdentitySubject).IsUnique();
            b.Property(x => x.Email).HasMaxLength(320).IsRequired();
            b.Property(x => x.DisplayName).HasMaxLength(120);
            b.Property(x => x.PreferredTimeZone).HasMaxLength(100).IsRequired();
            b.Property(x => x.PreferredLocale).HasMaxLength(20).IsRequired();
        });

        modelBuilder.Entity<Device>(b =>
        {
            b.ToTable("Devices");
            b.HasKey(x => x.DeviceId);
            b.Property(x => x.DeviceName).HasMaxLength(100).IsRequired();
            b.Property(x => x.Platform).HasConversion<string>().HasMaxLength(20).IsRequired();
            b.HasIndex(x => new { x.UserId, x.RevokedAt });
        });

        modelBuilder.Entity<VaultItem>(b =>
        {
            b.ToTable("VaultItems");
            b.HasKey(x => x.VaultItemId);
            b.Property(x => x.ItemType).HasConversion<string>().HasMaxLength(30).IsRequired();
            b.Property(x => x.Category).HasMaxLength(40).IsRequired();
            b.Property(x => x.DisplayName).HasMaxLength(120);
            b.Property(x => x.EncryptedPayload).IsRequired();
            b.Property(x => x.Nonce).HasMaxLength(32).IsRequired();
            b.Property(x => x.AuthTag).HasMaxLength(32);
            b.Property(x => x.Algorithm).HasMaxLength(40).IsRequired();
            b.Property(x => x.MaskedIdentifier).HasMaxLength(32);
            b.Property(x => x.LastFour).HasMaxLength(4).IsFixedLength();
            b.HasIndex(x => new { x.UserId, x.ItemType, x.ArchivedAt, x.UpdatedAt });
        });

        modelBuilder.Entity<Attachment>(b =>
        {
            b.ToTable("Attachments");
            b.HasKey(x => x.AttachmentId);
            b.Property(x => x.StorageObjectKey).HasMaxLength(500).IsRequired();
            b.Property(x => x.ContentType).HasMaxLength(100).IsRequired();
            b.Property(x => x.Nonce).HasMaxLength(32).IsRequired();
            b.Property(x => x.AuthTag).HasMaxLength(32);
            b.Property(x => x.Algorithm).HasMaxLength(40).IsRequired();
            b.HasIndex(x => new { x.UserId, x.VaultItemId });
        });

        modelBuilder.Entity<AuditEvent>(b =>
        {
            b.ToTable("AuditEvents");
            b.HasKey(x => x.AuditEventId);
            b.Property(x => x.EventType).HasMaxLength(60).IsRequired();
            b.Property(x => x.CorrelationId).HasMaxLength(100);
            b.HasIndex(x => new { x.UserId, x.CreatedAt });
        });

        modelBuilder.Entity<Reminder>(b =>
        {
            b.ToTable("Reminders");
            b.HasKey(x => x.ReminderId);
            b.Property(x => x.TitleCiphertext).IsRequired();
            b.Property(x => x.TimeZoneId).HasMaxLength(100).IsRequired();
            b.Property(x => x.RecurrenceRule).HasMaxLength(500);
            b.Property(x => x.ReminderOffsetsJson).HasMaxLength(500);
            b.Property(x => x.Status).HasConversion<string>().HasMaxLength(20).IsRequired();
            b.HasIndex(x => new { x.Status, x.NextFireAtUtc });
            b.HasIndex(x => new { x.UserId, x.DueAtUtc });
        });

        modelBuilder.Entity<ReminderDelivery>(b =>
        {
            b.ToTable("ReminderDeliveries");
            b.HasKey(x => x.DeliveryId);
            b.Property(x => x.IdempotencyKey).HasMaxLength(100).IsRequired();
            b.HasIndex(x => x.IdempotencyKey).IsUnique();
            b.Property(x => x.Status).HasConversion<string>().HasMaxLength(20).IsRequired();
            b.Property(x => x.ProviderMessageId).HasMaxLength(200);
        });

        modelBuilder.Entity<CalendarEvent>(b =>
        {
            b.ToTable("CalendarEvents");
            b.HasKey(x => x.CalendarEventId);
            b.Property(x => x.TitleCiphertext).IsRequired();
            b.Property(x => x.EventType).HasConversion<string>().HasMaxLength(30).IsRequired();
            b.Property(x => x.TimeZoneId).HasMaxLength(100).IsRequired();
            b.Property(x => x.RecurrenceRule).HasMaxLength(500);
            b.Property(x => x.ReminderOffsetsJson).HasMaxLength(500);
            b.HasIndex(x => new { x.UserId, x.EventDate });
        });

        modelBuilder.Entity<NotificationPreference>(b =>
        {
            b.ToTable("NotificationPreferences");
            b.HasKey(x => x.NotificationPreferenceId);
            b.Property(x => x.TimeZoneId).HasMaxLength(100).IsRequired();
            b.HasIndex(x => x.UserId).IsUnique();
        });

        modelBuilder.Entity<NotificationEndpoint>(b =>
        {
            b.ToTable("NotificationEndpoints");
            b.HasKey(x => x.NotificationEndpointId);
            b.Property(x => x.Provider).HasMaxLength(20).IsRequired();
            b.Property(x => x.TokenCiphertext).IsRequired();
            b.HasIndex(x => new { x.DeviceId, x.IsEnabled });
        });

        modelBuilder.Entity<WrappedVaultKey>(b =>
        {
            b.ToTable("WrappedVaultKeys");
            b.HasKey(x => x.WrappedVaultKeyId);
            b.Property(x => x.WrappedKeyMaterial).IsRequired();
            b.Property(x => x.WrappingAlgorithm).HasMaxLength(60).IsRequired();
            b.HasIndex(x => new { x.UserId, x.RevokedAt });
        });
    }
}
