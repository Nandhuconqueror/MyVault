using System.Buffers.Binary;

namespace MyVault.Domain.Security;

public sealed record MvaultHeaderInfo(
    byte FormatVersion,
    byte AlgorithmId,
    int KeyVersion,
    ReadOnlyMemory<byte> Nonce,
    ReadOnlyMemory<byte> AuthTag);

public static class MvaultHeaderValidator
{
    public const int HeaderBytes = 38;
    public const byte SupportedFormatVersion = 0x01;
    public const byte SupportedAlgorithmAes256Gcm = 0x01;
    private static readonly byte[] Magic = "MVLT"u8.ToArray();

    public static MvaultHeaderInfo ValidateAndExtract(ReadOnlySpan<byte> containerBytes)
    {
        if (containerBytes.Length <= HeaderBytes)
        {
            throw new ArgumentException("Encrypted .mvault container is empty or truncated.");
        }

        if (!containerBytes[..4].SequenceEqual(Magic))
        {
            throw new ArgumentException("Invalid .mvault magic header.");
        }

        var formatVersion = containerBytes[4];
        if (formatVersion != SupportedFormatVersion)
        {
            throw new ArgumentException($"Unsupported .mvault format version: {formatVersion}.");
        }

        var algorithmId = containerBytes[5];
        if (algorithmId != SupportedAlgorithmAes256Gcm)
        {
            throw new ArgumentException($"Unsupported .mvault algorithm id: {algorithmId}.");
        }

        var keyVersion = BinaryPrimitives.ReadInt32BigEndian(containerBytes.Slice(6, 4));
        if (keyVersion <= 0)
        {
            throw new ArgumentException("Invalid .mvault key version.");
        }

        var nonce = containerBytes.Slice(10, 12).ToArray();
        var authTag = containerBytes.Slice(22, 16).ToArray();

        return new MvaultHeaderInfo(formatVersion, algorithmId, keyVersion, nonce, authTag);
    }
}
