namespace MyVault.Domain.Entities;

public sealed class WrappedVaultKey
{
    public Guid WrappedVaultKeyId { get; private set; }
    public Guid UserId { get; private set; }
    public Guid? DeviceId { get; private set; }
    public int KeyVersion { get; private set; }
    public byte[] WrappedKeyMaterial { get; private set; } = [];
    public string WrappingAlgorithm { get; private set; } = string.Empty;
    public DateTime CreatedAt { get; private set; }
    public DateTime? RevokedAt { get; private set; }

    public bool IsRevoked => RevokedAt.HasValue;

    private WrappedVaultKey() { }

    public WrappedVaultKey(
        Guid wrappedVaultKeyId,
        Guid userId,
        Guid? deviceId,
        int keyVersion,
        byte[] wrappedKeyMaterial,
        string wrappingAlgorithm)
    {
        if (wrappedVaultKeyId == Guid.Empty) throw new ArgumentException("WrappedVaultKeyId is required.", nameof(wrappedVaultKeyId));
        if (userId == Guid.Empty) throw new ArgumentException("UserId is required.", nameof(userId));
        if (keyVersion <= 0) throw new ArgumentException("KeyVersion must be > 0.", nameof(keyVersion));
        if (wrappedKeyMaterial.Length == 0) throw new ArgumentException("WrappedKeyMaterial is required.", nameof(wrappedKeyMaterial));
        if (string.IsNullOrWhiteSpace(wrappingAlgorithm)) throw new ArgumentException("WrappingAlgorithm is required.", nameof(wrappingAlgorithm));

        WrappedVaultKeyId = wrappedVaultKeyId;
        UserId = userId;
        DeviceId = deviceId;
        KeyVersion = keyVersion;
        WrappedKeyMaterial = wrappedKeyMaterial;
        WrappingAlgorithm = wrappingAlgorithm.Trim();
        CreatedAt = DateTime.UtcNow;
    }

    public void Revoke()
    {
        RevokedAt ??= DateTime.UtcNow;
    }
}
