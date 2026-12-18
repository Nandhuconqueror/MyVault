namespace MyVault.Domain.Entities;

public sealed class Attachment
{
    public Guid AttachmentId { get; private set; }
    public Guid VaultItemId { get; private set; }
    public Guid UserId { get; private set; }
    public string StorageObjectKey { get; private set; } = string.Empty;
    public byte[]? EncryptedFileName { get; private set; }
    public string ContentType { get; private set; } = string.Empty;
    public long EncryptedSizeBytes { get; private set; }
    public byte[] Nonce { get; private set; } = [];
    public byte[]? AuthTag { get; private set; }
    public string Algorithm { get; private set; } = "AES-256-GCM";
    public int KeyVersion { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public DateTime? DeletedAt { get; private set; }

    private Attachment() { }

    public Attachment(
        Guid attachmentId,
        Guid vaultItemId,
        Guid userId,
        string storageObjectKey,
        byte[]? encryptedFileName,
        string contentType,
        long encryptedSizeBytes,
        byte[] nonce,
        byte[]? authTag,
        string algorithm,
        int keyVersion)
    {
        if (attachmentId == Guid.Empty) throw new ArgumentException("AttachmentId is required.", nameof(attachmentId));
        if (vaultItemId == Guid.Empty) throw new ArgumentException("VaultItemId is required.", nameof(vaultItemId));
        if (userId == Guid.Empty) throw new ArgumentException("UserId is required.", nameof(userId));
        if (string.IsNullOrWhiteSpace(storageObjectKey)) throw new ArgumentException("StorageObjectKey is required.", nameof(storageObjectKey));
        if (encryptedSizeBytes <= 0) throw new ArgumentException("EncryptedSizeBytes must be > 0.", nameof(encryptedSizeBytes));
        if (keyVersion <= 0) throw new ArgumentException("KeyVersion must be > 0.", nameof(keyVersion));

        AttachmentId = attachmentId;
        VaultItemId = vaultItemId;
        UserId = userId;
        StorageObjectKey = storageObjectKey.Trim();
        EncryptedFileName = encryptedFileName;
        ContentType = string.IsNullOrWhiteSpace(contentType) ? "application/octet-stream" : contentType.Trim();
        EncryptedSizeBytes = encryptedSizeBytes;
        Nonce = nonce;
        AuthTag = authTag;
        Algorithm = string.IsNullOrWhiteSpace(algorithm) ? "AES-256-GCM" : algorithm.Trim();
        KeyVersion = keyVersion;
        CreatedAt = DateTime.UtcNow;
    }

    public void MarkDeleted()
    {
        DeletedAt ??= DateTime.UtcNow;
    }
}
