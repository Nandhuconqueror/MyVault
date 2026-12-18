namespace MyVault.Domain.Entities;

public enum VaultItemType
{
    Card = 1,
    IdentityDocument = 2,
    Other = 3
}

public sealed class VaultItem
{
    public Guid VaultItemId { get; private set; }
    public Guid UserId { get; private set; }
    public VaultItemType ItemType { get; private set; }
    public string Category { get; private set; } = string.Empty;
    public string? DisplayName { get; private set; }
    public byte[] EncryptedPayload { get; private set; } = [];
    public byte[] Nonce { get; private set; } = [];
    public byte[]? AuthTag { get; private set; }
    public string Algorithm { get; private set; } = "AES-256-GCM";
    public int KeyVersion { get; private set; }
    public int SchemaVersion { get; private set; }
    public string? MaskedIdentifier { get; private set; }
    public string? LastFour { get; private set; }
    public DateOnly? ExpiryDate { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public DateTime UpdatedAt { get; private set; }
    public DateTime? ArchivedAt { get; private set; }
    public DateTime? DeletedAt { get; private set; }

    private VaultItem() { }

    public VaultItem(
        Guid vaultItemId,
        Guid userId,
        VaultItemType itemType,
        string category,
        string? displayName,
        byte[] encryptedPayload,
        byte[] nonce,
        byte[]? authTag,
        string algorithm,
        int keyVersion,
        int schemaVersion,
        string? maskedIdentifier = null,
        string? lastFour = null,
        DateOnly? expiryDate = null)
    {
        if (vaultItemId == Guid.Empty) throw new ArgumentException("VaultItemId is required.", nameof(vaultItemId));
        if (userId == Guid.Empty) throw new ArgumentException("UserId is required.", nameof(userId));
        if (string.IsNullOrWhiteSpace(category)) throw new ArgumentException("Category is required.", nameof(category));
        if (encryptedPayload.Length == 0) throw new ArgumentException("EncryptedPayload is required.", nameof(encryptedPayload));
        if (nonce.Length == 0 || nonce.Length > 32) throw new ArgumentException("Invalid Nonce length.", nameof(nonce));
        if (authTag is not null && authTag.Length > 32) throw new ArgumentException("Invalid AuthTag length.", nameof(authTag));
        if (keyVersion <= 0) throw new ArgumentException("KeyVersion must be > 0.", nameof(keyVersion));
        if (schemaVersion <= 0) throw new ArgumentException("SchemaVersion must be > 0.", nameof(schemaVersion));
        if (lastFour is not null && lastFour.Length != 4) throw new ArgumentException("LastFour must be 4 characters.", nameof(lastFour));

        VaultItemId = vaultItemId;
        UserId = userId;
        ItemType = itemType;
        Category = category.Trim();
        DisplayName = string.IsNullOrWhiteSpace(displayName) ? null : displayName.Trim();
        EncryptedPayload = encryptedPayload;
        Nonce = nonce;
        AuthTag = authTag;
        Algorithm = string.IsNullOrWhiteSpace(algorithm) ? "AES-256-GCM" : algorithm.Trim();
        KeyVersion = keyVersion;
        SchemaVersion = schemaVersion;
        MaskedIdentifier = string.IsNullOrWhiteSpace(maskedIdentifier) ? null : maskedIdentifier.Trim();
        LastFour = lastFour;
        ExpiryDate = expiryDate;
        CreatedAt = DateTime.UtcNow;
        UpdatedAt = CreatedAt;
    }

    public void Update(
        string category,
        string? displayName,
        byte[] encryptedPayload,
        byte[] nonce,
        byte[]? authTag,
        string algorithm,
        int keyVersion,
        int schemaVersion,
        string? maskedIdentifier,
        string? lastFour,
        DateOnly? expiryDate)
    {
        if (DeletedAt.HasValue) throw new InvalidOperationException("Cannot update a deleted vault item.");
        if (encryptedPayload.Length == 0) throw new ArgumentException("EncryptedPayload is required.", nameof(encryptedPayload));
        if (nonce.Length == 0 || nonce.Length > 32) throw new ArgumentException("Invalid Nonce length.", nameof(nonce));
        if (keyVersion <= 0) throw new ArgumentException("KeyVersion must be > 0.", nameof(keyVersion));
        if (lastFour is not null && lastFour.Length != 4) throw new ArgumentException("LastFour must be 4 characters.", nameof(lastFour));

        Category = category.Trim();
        DisplayName = string.IsNullOrWhiteSpace(displayName) ? null : displayName.Trim();
        EncryptedPayload = encryptedPayload;
        Nonce = nonce;
        AuthTag = authTag;
        Algorithm = string.IsNullOrWhiteSpace(algorithm) ? "AES-256-GCM" : algorithm.Trim();
        KeyVersion = keyVersion;
        SchemaVersion = schemaVersion;
        MaskedIdentifier = string.IsNullOrWhiteSpace(maskedIdentifier) ? null : maskedIdentifier.Trim();
        LastFour = lastFour;
        ExpiryDate = expiryDate;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Archive()
    {
        if (DeletedAt.HasValue) throw new InvalidOperationException("Cannot archive a deleted vault item.");
        ArchivedAt ??= DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Unarchive()
    {
        ArchivedAt = null;
        UpdatedAt = DateTime.UtcNow;
    }

    public void MarkDeleted()
    {
        DeletedAt ??= DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
    }
}
