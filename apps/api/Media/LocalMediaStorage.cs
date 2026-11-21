using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;
using PersonalBranding.Api.Media.Storage;

namespace PersonalBranding.Api.Media;

public interface ILocalMediaStorage
{
    Task<StoredMedia> StoreAsync(Stream source, string fileName, string declaredContentType, CancellationToken cancellationToken = default);
    Task<Stream> OpenReadAsync(string storageKey, CancellationToken cancellationToken = default);
    Task<bool> DeleteAsync(string storageKey, CancellationToken cancellationToken = default);
}

public sealed record StoredMedia(string StorageKey, string ContentType, long Size, string Sha256);

/// <summary>
/// Stores validated media outside the web root. Keys are random base64url identifiers, never paths.
/// This adapter validates format and delegates malware inspection to an optional scanner seam; it does not claim malware detection itself.
/// </summary>
public sealed class LocalMediaStorage : ILocalMediaStorage
{
    public const string RootConfigurationKey = "Media:StorageRoot";
    public const string MaxUploadBytesConfigurationKey = "Media:MaxUploadBytes";
    public const string RequireUploadScanConfigurationKey = "Media:RequireUploadScan";

    private const long DefaultMaximumBytes = 25L * 1024 * 1024;
    private const int BufferSize = 64 * 1024;
    private const int SniffSize = 12;
    private readonly string configuredRoot;
    private readonly string webRoot;
    private readonly long maximumBytes;
    private readonly bool scannerRequired;
    private readonly IUploadScanner? scanner;
    private readonly string environmentName;

    public LocalMediaStorage(IConfiguration configuration, IWebHostEnvironment environment, IEnumerable<IUploadScanner> scanners)
    {
        ArgumentNullException.ThrowIfNull(configuration);
        ArgumentNullException.ThrowIfNull(environment);
        ArgumentNullException.ThrowIfNull(scanners);

        var root = configuration[RootConfigurationKey];
        if (string.IsNullOrWhiteSpace(root))
            throw new InvalidOperationException($"Configuration '{RootConfigurationKey}' must be set to an absolute, non-public directory.");
        if (!Path.IsPathFullyQualified(root))
            throw new InvalidOperationException($"Configuration '{RootConfigurationKey}' must be an absolute path.");

        configuredRoot = Path.GetFullPath(root);
        webRoot = Path.GetFullPath(environment.WebRootPath ?? Path.Combine(environment.ContentRootPath, "wwwroot"));
        EnsureOutsideWebRoot(configuredRoot, webRoot);

        maximumBytes = configuration.GetValue<long?>(MaxUploadBytesConfigurationKey) ?? DefaultMaximumBytes;
        if (maximumBytes <= 0)
            throw new InvalidOperationException($"Configuration '{MaxUploadBytesConfigurationKey}' must be positive.");

        var configuredScanners = scanners.Take(2).ToArray();
        if (configuredScanners.Length > 1)
            throw new InvalidOperationException("Register at most one IUploadScanner implementation.");
        scanner = configuredScanners.SingleOrDefault();
        environmentName = environment.EnvironmentName;
        scannerRequired = environment.IsProduction() || configuration.GetValue<bool>(RequireUploadScanConfigurationKey);
    }

    public async Task<StoredMedia> StoreAsync(Stream source, string fileName, string declaredContentType, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(source);
        if (!source.CanRead) throw new MediaValidationException("The upload stream is not readable.");
        ValidateFileName(fileName);
        var extensionType = GetAllowedTypeForExtension(fileName);
        var declaredType = GetAllowedDeclaredType(declaredContentType);
        if (!string.Equals(extensionType, declaredType, StringComparison.OrdinalIgnoreCase))
            throw new MediaValidationException("The file extension and declared content type do not match.");

        if (scannerRequired && scanner is null)
            throw new UploadScannerUnavailableException($"Uploads are disabled in {environmentName}: no IUploadScanner is configured.");

        var root = await EnsureStorageRootAsync(cancellationToken);
        var tempPath = Path.Combine(root, $".upload-{CreateStorageKey()}.tmp");
        var moved = false;
        try
        {
            var (size, hash, prefix) = await CopyAndHashAsync(source, tempPath, cancellationToken);
            var sniffedType = DetectContentType(prefix);
            if (sniffedType is null || !string.Equals(sniffedType, extensionType, StringComparison.OrdinalIgnoreCase))
                throw new MediaValidationException("The file signature does not match its extension and declared content type.");

            if (scanner is not null)
            {
                await using var scanStream = new FileStream(tempPath, FileMode.Open, FileAccess.Read, FileShare.Read, BufferSize, FileOptions.Asynchronous | FileOptions.SequentialScan);
                UploadScanResult scanResult;
                try
                {
                    scanResult = await scanner.ScanAsync(scanStream, cancellationToken);
                }
                catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
                {
                    throw;
                }
                catch (Exception exception)
                {
                    throw new UploadScanFailedException("The configured upload scanner failed; the file was not stored.", exception);
                }

                if (!scanResult.IsClean)
                    throw new MediaValidationException("The configured upload scanner rejected the file.");
            }

            var key = CreateStorageKey();
            var finalPath = ResolveKeyPath(root, key);
            File.Move(tempPath, finalPath, overwrite: false);
            moved = true;
            return new StoredMedia(key, sniffedType, size, hash);
        }
        finally
        {
            if (!moved)
            {
                try { File.Delete(tempPath); }
                catch (FileNotFoundException) { }
            }
        }
    }

    public async Task<Stream> OpenReadAsync(string storageKey, CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var root = await EnsureStorageRootAsync(cancellationToken);
        var path = ResolveKeyPath(root, storageKey);
        EnsureRegularFile(path);
        return new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read, BufferSize, FileOptions.Asynchronous | FileOptions.SequentialScan);
    }

    public async Task<bool> DeleteAsync(string storageKey, CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var root = await EnsureStorageRootAsync(cancellationToken);
        var path = ResolveKeyPath(root, storageKey);
        EnsureRegularFileIfPresent(path);
        if (!File.Exists(path)) return false;
        File.Delete(path);
        return true;
    }

    private Task<string> EnsureStorageRootAsync(CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        Directory.CreateDirectory(configuredRoot);
        var resolvedRoot = ResolveExistingDirectoryLinks(configuredRoot);
        var resolvedWebRoot = ResolveExistingDirectoryLinks(webRoot);
        EnsureOutsideWebRoot(resolvedRoot, resolvedWebRoot);
        return Task.FromResult(resolvedRoot);
    }

    private async Task<(long Size, string Sha256, byte[] Prefix)> CopyAndHashAsync(Stream source, string tempPath, CancellationToken cancellationToken)
    {
        var buffer = new byte[BufferSize];
        var prefix = new byte[SniffSize];
        var prefixLength = 0;
        long total = 0;
        using var hash = System.Security.Cryptography.IncrementalHash.CreateHash(System.Security.Cryptography.HashAlgorithmName.SHA256);
        await using (var destination = new FileStream(tempPath, FileMode.CreateNew, FileAccess.Write, FileShare.None, BufferSize, FileOptions.Asynchronous | FileOptions.SequentialScan))
        {
            while (true)
            {
                var read = await source.ReadAsync(buffer.AsMemory(0, buffer.Length), cancellationToken);
                if (read == 0) break;
                if (read > maximumBytes - total)
                    throw new MediaValidationException($"The upload exceeds the configured maximum of {maximumBytes} bytes.");

                var copyToPrefix = Math.Min(read, prefix.Length - prefixLength);
                if (copyToPrefix > 0)
                {
                    buffer.AsSpan(0, copyToPrefix).CopyTo(prefix.AsSpan(prefixLength));
                    prefixLength += copyToPrefix;
                }
                hash.AppendData(buffer, 0, read);
                await destination.WriteAsync(buffer.AsMemory(0, read), cancellationToken);
                total += read;
            }
            await destination.FlushAsync(cancellationToken);
        }

        if (total == 0) throw new MediaValidationException("The upload is empty.");
        return (total, Convert.ToHexString(hash.GetHashAndReset()).ToLowerInvariant(), prefix.AsSpan(0, prefixLength).ToArray());
    }

    private static string? DetectContentType(ReadOnlySpan<byte> bytes)
    {
        if (bytes.Length >= 3 && bytes[0] == 0xFF && bytes[1] == 0xD8 && bytes[2] == 0xFF) return "image/jpeg";
        if (bytes.Length >= 8 && bytes[..8].SequenceEqual(new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A })) return "image/png";
        if (bytes.Length >= 12 && bytes[..4].SequenceEqual("RIFF"u8) && bytes[8..12].SequenceEqual("WEBP"u8)) return "image/webp";
        if (bytes.Length >= 5 && bytes[..5].SequenceEqual("%PDF-"u8)) return "application/pdf";
        return null;
    }

    private static string GetAllowedTypeForExtension(string fileName)
    {
        var extension = Path.GetExtension(fileName);
        return extension.ToLowerInvariant() switch
        {
            ".jpg" or ".jpeg" => "image/jpeg",
            ".png" => "image/png",
            ".webp" => "image/webp",
            ".pdf" => "application/pdf",
            _ => throw new MediaValidationException("Only JPEG, PNG, WebP, and PDF uploads are accepted.")
        };
    }

    private static string GetAllowedDeclaredType(string contentType)
    {
        if (string.IsNullOrWhiteSpace(contentType)) throw new MediaValidationException("A supported content type must be declared.");
        var normalized = contentType.Trim();
        if (normalized.Equals("image/jpeg", StringComparison.OrdinalIgnoreCase)) return "image/jpeg";
        if (normalized.Equals("image/png", StringComparison.OrdinalIgnoreCase)) return "image/png";
        if (normalized.Equals("image/webp", StringComparison.OrdinalIgnoreCase)) return "image/webp";
        if (normalized.Equals("application/pdf", StringComparison.OrdinalIgnoreCase)) return "application/pdf";
        throw new MediaValidationException("Only JPEG, PNG, WebP, and PDF uploads are accepted.");
    }

    private static void ValidateFileName(string fileName)
    {
        if (string.IsNullOrWhiteSpace(fileName) || fileName.Length > 255 || fileName.IndexOfAny(['\0', '/', '\\']) >= 0 || fileName is "." or "..")
            throw new MediaValidationException("The upload filename must be a simple filename with a supported extension.");
    }

    private static string CreateStorageKey() => Convert.ToBase64String(System.Security.Cryptography.RandomNumberGenerator.GetBytes(32))
        .TrimEnd('=')
        .Replace('+', '-')
        .Replace('/', '_');

    private static string ResolveKeyPath(string root, string storageKey)
    {
        if (string.IsNullOrEmpty(storageKey) || storageKey.Length != 43 || storageKey.Any(character => !(char.IsAsciiLetterOrDigit(character) || character is '-' or '_')))
            throw new MediaValidationException("The storage key is invalid.");

        var path = Path.GetFullPath(Path.Combine(root, storageKey));
        var parent = Path.GetDirectoryName(path);
        if (!string.Equals(parent, root, OperatingSystem.IsWindows() ? StringComparison.OrdinalIgnoreCase : StringComparison.Ordinal))
            throw new MediaValidationException("The storage key is invalid.");
        return path;
    }

    private static void EnsureRegularFile(string path)
    {
        if (!File.Exists(path)) throw new FileNotFoundException("Stored media was not found.");
        var attributes = File.GetAttributes(path);
        if ((attributes & FileAttributes.Directory) != 0 || (attributes & FileAttributes.ReparsePoint) != 0)
            throw new MediaValidationException("The storage key does not refer to a regular stored file.");
    }

    private static void EnsureRegularFileIfPresent(string path)
    {
        if (!File.Exists(path)) return;
        var attributes = File.GetAttributes(path);
        if ((attributes & FileAttributes.Directory) != 0 || (attributes & FileAttributes.ReparsePoint) != 0)
            throw new MediaValidationException("The storage key does not refer to a regular stored file.");
    }

    private static string ResolveExistingDirectoryLinks(string path)
    {
        var fullPath = Path.GetFullPath(path);
        var root = Path.GetPathRoot(fullPath) ?? throw new InvalidOperationException("A rooted storage path is required.");
        var current = root;
        var segments = fullPath[root.Length..].Split([Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar], StringSplitOptions.RemoveEmptyEntries);
        foreach (var segment in segments)
        {
            current = Path.Combine(current, segment);
            if (!Directory.Exists(current)) continue;
            var info = new DirectoryInfo(current);
            var target = info.ResolveLinkTarget(returnFinalTarget: true);
            if (target is not null) current = target.FullName;
        }
        return Path.GetFullPath(current);
    }

    private static void EnsureOutsideWebRoot(string storageRoot, string publicRoot)
    {
        var relative = Path.GetRelativePath(publicRoot, storageRoot);
        if (relative == "." || (!Path.IsPathRooted(relative) && relative != ".." && !relative.StartsWith($"..{Path.DirectorySeparatorChar}", StringComparison.Ordinal) && !relative.StartsWith($"..{Path.AltDirectorySeparatorChar}", StringComparison.Ordinal)))
            throw new InvalidOperationException($"Configuration '{RootConfigurationKey}' must resolve outside the web root.");
    }
}

public sealed class MediaValidationException(string message) : Exception(message);
public sealed class UploadScannerUnavailableException(string message) : InvalidOperationException(message);
public sealed class UploadScanFailedException(string message, Exception innerException) : InvalidOperationException(message, innerException);
