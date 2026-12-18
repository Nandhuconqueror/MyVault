using MyVault.Application.Interfaces;

namespace MyVault.Infrastructure.Storage;

public sealed class LocalFileBlobStorageService : IBlobStorageService
{
    private readonly string _rootPath;

    public LocalFileBlobStorageService(string rootPath)
    {
        _rootPath = Path.GetFullPath(rootPath);
        Directory.CreateDirectory(_rootPath);
    }

    public async Task PutEncryptedBlobAsync(string objectKey, ReadOnlyMemory<byte> ciphertextBytes, CancellationToken ct = default)
    {
        var fullPath = ResolveSafePath(objectKey);
        var dir = Path.GetDirectoryName(fullPath);
        if (!string.IsNullOrEmpty(dir))
        {
            Directory.CreateDirectory(dir);
        }
        await File.WriteAllBytesAsync(fullPath, ciphertextBytes.ToArray(), ct);
    }

    public async Task<byte[]?> GetEncryptedBlobAsync(string objectKey, CancellationToken ct = default)
    {
        var fullPath = ResolveSafePath(objectKey);
        if (!File.Exists(fullPath))
        {
            return null;
        }
        return await File.ReadAllBytesAsync(fullPath, ct);
    }

    public Task DeleteEncryptedBlobAsync(string objectKey, CancellationToken ct = default)
    {
        var fullPath = ResolveSafePath(objectKey);
        if (File.Exists(fullPath))
        {
            File.Delete(fullPath);
        }
        return Task.CompletedTask;
    }

    private string ResolveSafePath(string objectKey)
    {
        var sanitized = objectKey.Replace('\\', '/').TrimStart('/');
        var combined = Path.GetFullPath(Path.Combine(_rootPath, sanitized));
        if (!combined.StartsWith(_rootPath, StringComparison.OrdinalIgnoreCase))
        {
            throw new UnauthorizedAccessException("Invalid blob storage object key.");
        }
        return combined;
    }
}
