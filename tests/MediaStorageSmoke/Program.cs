using System.Security.Cryptography;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.FileProviders;
using PersonalBranding.Api.Media;
using PersonalBranding.Api.Media.Storage;

var scratch = Path.Combine(Path.GetTempPath(), $"personalwebsite-media-smoke-{Guid.NewGuid():N}");
var webRoot = Path.Combine(scratch, "wwwroot");
var storageRoot = Path.Combine(scratch, "private-media");
Directory.CreateDirectory(webRoot);
var environment = new SmokeEnvironment(scratch, webRoot, "Development");
var passed = 0;

try
{
    var storage = CreateStorage(environment, storageRoot, 64);
    foreach (var (name, contentType, payload) in new[]
    {
        ("image.jpg", "image/jpeg", new byte[] { 0xFF, 0xD8, 0xFF, 0xE0, 1, 2, 3 }),
        ("image.png", "image/png", new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 1 }),
        ("image.webp", "image/webp", "RIFF"u8.ToArray().Concat(new byte[] { 0, 0, 0, 0 }).Concat("WEBP"u8.ToArray()).ToArray()),
        ("document.pdf", "application/pdf", "%PDF-1.7"u8.ToArray())
    })
    {
        await using Stream input = name == "image.jpg" ? new ChunkedReadStream(payload, 2) : new MemoryStream(payload);
        var stored = await storage.StoreAsync(input, name, contentType);
        Assert(stored.ContentType == contentType, $"content type for {name}");
        Assert(stored.Size == payload.Length, $"size for {name}");
        Assert(stored.Sha256 == Convert.ToHexString(SHA256.HashData(payload)).ToLowerInvariant(), $"SHA-256 for {name}");
        Assert(stored.StorageKey.Length == 43 && stored.StorageKey.All(c => char.IsAsciiLetterOrDigit(c) || c is '-' or '_'), $"opaque key for {name}");
        Assert(!stored.StorageKey.Contains('.') && !stored.StorageKey.Contains('/') && !stored.StorageKey.Contains('\\'), $"key is not a path for {name}");
        Assert(File.Exists(Path.Combine(storageRoot, stored.StorageKey)), $"stored outside web root for {name}");
        Assert(!File.Exists(Path.Combine(webRoot, stored.StorageKey)), $"not stored in web root for {name}");
        using var copy = new MemoryStream();
        await using (var read = await storage.OpenReadAsync(stored.StorageKey))
            await read.CopyToAsync(copy);
        Assert(copy.ToArray().SequenceEqual(payload), $"read-back for {name}");
        Assert(await storage.DeleteAsync(stored.StorageKey), $"delete {name}");
        Assert(!await storage.DeleteAsync(stored.StorageKey), $"missing key delete result for {name}");
        passed++;
    }

    await ExpectAsync<MediaValidationException>(() => storage.StoreAsync(new MemoryStream([0xFF, 0xD8, 0xFF]), "spoof.png", "image/png"), "extension/MIME/signature mismatch rejected");
    await ExpectAsync<MediaValidationException>(() => storage.StoreAsync(new MemoryStream([0xFF, 0xD8, 0xFF]), "photo.jpg", "application/pdf"), "declared MIME mismatch rejected");
    await ExpectAsync<MediaValidationException>(() => storage.StoreAsync(new MemoryStream(new byte[65]), "large.jpg", "image/jpeg"), "oversize stream rejected");
    await ExpectAsync<MediaValidationException>(() => storage.OpenReadAsync("../outside"), "path traversal key rejected");
    await ExpectAsync<MediaValidationException>(() => storage.OpenReadAsync(null!), "null storage key rejected");
    await ExpectAsync<MediaValidationException>(() => storage.StoreAsync(new MemoryStream([0xFF, 0xD8, 0xFF]), "../photo.jpg", "image/jpeg"), "path-bearing filename rejected");
    var exactlyMaximumBytes = new byte[64];
    exactlyMaximumBytes[0] = 0xFF; exactlyMaximumBytes[1] = 0xD8; exactlyMaximumBytes[2] = 0xFF;
    var exactBoundary = await storage.StoreAsync(new MemoryStream(exactlyMaximumBytes), "limit.jpg", "image/jpeg");
    Assert(exactBoundary.Size == 64, "upload at configured maximum is accepted");
    await storage.DeleteAsync(exactBoundary.StorageKey);
    passed += 7;

    var productionRoot = Path.Combine(scratch, "production-media");
    var production = CreateStorage(new SmokeEnvironment(scratch, webRoot, "Production"), productionRoot, 64);
    await ExpectAsync<UploadScannerUnavailableException>(() => production.StoreAsync(new MemoryStream([0xFF, 0xD8, 0xFF]), "photo.jpg", "image/jpeg"), "production fails closed without scanner");
    Assert(!Directory.Exists(productionRoot), "no production upload written without scanner");
    passed++;

    var scannedProductionRoot = Path.Combine(scratch, "production-scanned-media");
    var scannedProduction = new LocalMediaStorage(CreateConfiguration(scannedProductionRoot, 64), new SmokeEnvironment(scratch, webRoot, "Production"), [new ReadingCleanScanner()]);
    var scannedUpload = await scannedProduction.StoreAsync(new MemoryStream([0xFF, 0xD8, 0xFF, 1]), "photo.jpg", "image/jpeg");
    Assert(File.Exists(Path.Combine(scannedProductionRoot, scannedUpload.StorageKey)), "configured production scanner permits the validated upload");
    passed++;

    var requiredRoot = Path.Combine(scratch, "scan-required-media");
    var scanRequired = new LocalMediaStorage(CreateConfiguration(requiredRoot, 64, requireScan: true), environment, []);
    await ExpectAsync<UploadScannerUnavailableException>(() => scanRequired.StoreAsync(new MemoryStream([0xFF, 0xD8, 0xFF]), "photo.jpg", "image/jpeg"), "explicit scanner requirement fails closed");
    Assert(!Directory.Exists(requiredRoot), "no upload written when explicit scanner requirement is unmet");
    passed++;

    var rejecting = new LocalMediaStorage(CreateConfiguration(Path.Combine(scratch, "scanner-rejects"), 64), environment, [new RejectingScanner()]);
    await ExpectAsync<MediaValidationException>(() => rejecting.StoreAsync(new MemoryStream([0xFF, 0xD8, 0xFF]), "photo.jpg", "image/jpeg"), "scanner rejection is fail-closed");
    Assert(!Directory.EnumerateFiles(Path.Combine(scratch, "scanner-rejects")).Any(), "scanner-rejected temp file removed");
    passed++;

    var scannerErrorRoot = Path.Combine(scratch, "scanner-errors");
    var scannerError = new LocalMediaStorage(CreateConfiguration(scannerErrorRoot, 64), environment, [new ThrowingScanner()]);
    await ExpectAsync<UploadScanFailedException>(() => scannerError.StoreAsync(new MemoryStream([0xFF, 0xD8, 0xFF]), "photo.jpg", "image/jpeg"), "scanner exception fails closed");
    Assert(!Directory.EnumerateFiles(scannerErrorRoot).Any(), "scanner-failure temp file removed");
    passed++;

    try
    {
        _ = CreateStorage(environment, Path.Combine(webRoot, "uploads"), 64);
        throw new InvalidOperationException("Expected a web-root storage path to be refused.");
    }
    catch (InvalidOperationException exception) when (exception.Message.Contains("outside the web root", StringComparison.Ordinal))
    {
        passed++;
    }

    Console.WriteLine($"PASS: {passed} media storage checks.");
    return 0;
}
finally
{
    if (Directory.Exists(scratch)) Directory.Delete(scratch, recursive: true);
}

static LocalMediaStorage CreateStorage(IWebHostEnvironment environment, string root, long maxBytes) => new(CreateConfiguration(root, maxBytes), environment, []);

static IConfiguration CreateConfiguration(string root, long maxBytes, bool requireScan = false) => new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
{
    [LocalMediaStorage.RootConfigurationKey] = root,
    [LocalMediaStorage.MaxUploadBytesConfigurationKey] = maxBytes.ToString(System.Globalization.CultureInfo.InvariantCulture),
    [LocalMediaStorage.RequireUploadScanConfigurationKey] = requireScan.ToString()
}).Build();

static void Assert(bool condition, string label)
{
    if (!condition) throw new InvalidOperationException($"Failed: {label}");
}

static async Task ExpectAsync<TException>(Func<Task> action, string label) where TException : Exception
{
    try { await action(); }
    catch (TException) { return; }
    throw new InvalidOperationException($"Failed: expected {typeof(TException).Name} for {label}.");
}

sealed class RejectingScanner : IUploadScanner
{
    public ValueTask<UploadScanResult> ScanAsync(Stream content, CancellationToken cancellationToken = default) => ValueTask.FromResult(new UploadScanResult(false));
}

sealed class ReadingCleanScanner : IUploadScanner
{
    public async ValueTask<UploadScanResult> ScanAsync(Stream content, CancellationToken cancellationToken = default)
    {
        var buffer = new byte[8];
        while (await content.ReadAsync(buffer, cancellationToken) > 0) { }
        return new UploadScanResult(true);
    }
}

sealed class ThrowingScanner : IUploadScanner
{
    public ValueTask<UploadScanResult> ScanAsync(Stream content, CancellationToken cancellationToken = default) => ValueTask.FromException<UploadScanResult>(new IOException("simulated scanner failure"));
}

sealed class ChunkedReadStream(byte[] data, int chunkSize) : Stream
{
    private int offset;
    public override bool CanRead => true;
    public override bool CanSeek => false;
    public override bool CanWrite => false;
    public override long Length => throw new NotSupportedException();
    public override long Position { get => throw new NotSupportedException(); set => throw new NotSupportedException(); }
    public override int Read(byte[] buffer, int offset, int count) => throw new NotSupportedException();
    public override ValueTask<int> ReadAsync(Memory<byte> buffer, CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();
        var count = Math.Min(Math.Min(buffer.Length, chunkSize), data.Length - offset);
        if (count <= 0) return ValueTask.FromResult(0);
        data.AsMemory(offset, count).CopyTo(buffer);
        offset += count;
        return ValueTask.FromResult(count);
    }
    public override void Flush() => throw new NotSupportedException();
    public override long Seek(long offset, SeekOrigin origin) => throw new NotSupportedException();
    public override void SetLength(long value) => throw new NotSupportedException();
    public override void Write(byte[] buffer, int offset, int count) => throw new NotSupportedException();
}

sealed class SmokeEnvironment(string contentRoot, string webRoot, string environmentName) : IWebHostEnvironment
{
    public string ApplicationName { get; set; } = "MediaStorageSmoke";
    public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    public string ContentRootPath { get; set; } = contentRoot;
    public string EnvironmentName { get; set; } = environmentName;
    public string WebRootPath { get; set; } = webRoot;
    public IFileProvider WebRootFileProvider { get; set; } = new PhysicalFileProvider(webRoot);
}
