namespace PersonalBranding.Api.Media.Storage;

/// <summary>An optional malware-inspection seam. Implementations must inspect the full stream and must not mutate it.</summary>
public interface IUploadScanner
{
    ValueTask<UploadScanResult> ScanAsync(Stream content, CancellationToken cancellationToken = default);
}

public sealed record UploadScanResult(bool IsClean);
