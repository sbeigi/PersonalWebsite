using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using PersonalBranding.Api.Features;
using PersonalBranding.Api.Infrastructure;
using PersonalBranding.Api.Media.Storage;

namespace PersonalBranding.Api.Media;

public sealed record MediaUpdateRequest(string Title, string? AltText, string License, string Visibility);
public static class MediaEndpoints
{
    private const long DefaultPerUserQuota = 100L * 1024 * 1024;
    public static void MapMediaEndpoints(this IEndpointRouteBuilder routes)
    {
        var api = routes.MapGroup("/api/v1").WithTags("Media");
        api.MapGet("/admin/media", List).RequireAuthorization("AdminMfa");
        api.MapPost("/admin/media", Upload).RequireAuthorization("AdminMfa").RequireRateLimiting("write");
        api.MapPut("/admin/media/{id:guid}", Update).RequireAuthorization("AdminMfa");
        api.MapPost("/admin/media/{id:guid}/archive", Archive).RequireAuthorization("AdminMfa");
        api.MapGet("/admin/media/{id:guid}/download", DownloadPrivate).RequireAuthorization("AdminMfa");
        api.MapGet("/public/media/{id:guid}", DownloadPublic).AllowAnonymous();
    }

    private static async Task<IResult> List(AppDbContext db, HttpContext ctx, CancellationToken ct)
    {
        ctx.Response.Headers.CacheControl = "no-store";
        var items = await db.MediaAssets.AsNoTracking().Where(x => x.ArchivedAt == null).OrderByDescending(x => x.CreatedAt)
            .Take(200).Select(x => new { x.Id, x.Title, x.AltText, x.OriginalFilename, x.ContentType, x.Size, x.Sha256, x.License, x.Visibility, x.Version, x.CreatedAt, x.UpdatedAt, x.UploadedBy }).ToListAsync(ct);
        return Results.Ok(new { items });
    }

    private static async Task<IResult> Upload(HttpContext ctx, ClaimsPrincipal principal, AppDbContext db, ILocalMediaStorage storage, IConfiguration config, CancellationToken ct)
    {
        if (!ctx.Request.HasFormContentType) return Results.StatusCode(StatusCodes.Status415UnsupportedMediaType);
        var actorText = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!Guid.TryParse(actorText, out var actor)) return Results.Unauthorized();
        IFormCollection form;
        try { form = await ctx.Request.ReadFormAsync(ct); }
        catch (InvalidDataException) { return Results.StatusCode(StatusCodes.Status413PayloadTooLarge); }
        var file = form.Files.GetFile("file");
        var title = form["title"].ToString().Trim(); var altText = form["altText"].ToString().Trim(); var license = form["license"].ToString().Trim();
        var visibility = string.IsNullOrWhiteSpace(form["visibility"]) ? "Draft" : form["visibility"].ToString();
        if (file is null || file.Length == 0 || title.Length is < 1 or > 240 || license.Length is < 1 or > 200 || altText.Length > 500 || visibility is not ("Draft" or "Public"))
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["request"] = ["Provide a file, title, license, optional alt text, and Draft or Public visibility."] });
        var maxUpload = config.GetValue<long?>(LocalMediaStorage.MaxUploadBytesConfigurationKey) ?? 25L * 1024 * 1024;
        if (file.Length > maxUpload) return Results.StatusCode(StatusCodes.Status413PayloadTooLarge);
        if (visibility == "Public" && file.ContentType.StartsWith("image/", StringComparison.OrdinalIgnoreCase) && string.IsNullOrWhiteSpace(altText)) return Results.ValidationProblem(new Dictionary<string, string[]> { ["altText"] = ["Public images require descriptive alternative text."] });
        var quota = config.GetValue<long?>("Media:PerUserQuotaBytes") ?? DefaultPerUserQuota;
        var now = DateTimeOffset.UtcNow;
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        var quotaLockKey = $"media-quota:{actor}";
        await db.Database.ExecuteSqlInterpolatedAsync($"SELECT pg_advisory_xact_lock(hashtext({quotaLockKey}))", ct);
        var used = await db.MediaAssets.Where(x => x.UploadedBy == actor).SumAsync(x => (long?)x.Size, ct) ?? 0;
        if (used > quota - file.Length) return Results.StatusCode(StatusCodes.Status413PayloadTooLarge);
        StoredMedia stored;
        try
        {
            await using var stream = file.OpenReadStream();
            stored = await storage.StoreAsync(stream, file.FileName, file.ContentType, ct);
        }
        catch (MediaValidationException) { return Results.ValidationProblem(new Dictionary<string, string[]> { ["file"] = ["The upload is empty or its extension, content type, or file signature is unsupported."] }); }
        catch (UploadScannerUnavailableException) { return Results.Problem("File upload is disabled until an upload scanner is configured.", statusCode: StatusCodes.Status503ServiceUnavailable); }
        catch (UploadScanFailedException) { return Results.Problem("File inspection failed; the upload was rejected.", statusCode: StatusCodes.Status503ServiceUnavailable); }
        var row = new MediaAsset { StorageKey = stored.StorageKey, OriginalFilename = Path.GetFileName(file.FileName), ContentType = stored.ContentType, Size = stored.Size, Sha256 = stored.Sha256, Title = title, AltText = string.IsNullOrWhiteSpace(altText) ? null : altText, License = license, Visibility = visibility, UploadedBy = actor, CreatedAt = now, UpdatedAt = now };
        db.MediaAssets.Add(row); db.AuditRecords.Add(new AuditRecord { ActorId = actor, Action = "media.upload", EntityType = "media", EntityId = row.Id.ToString(), CreatedAt = now });
        try { await db.SaveChangesAsync(ct); await tx.CommitAsync(ct); }
        catch
        {
            await tx.RollbackAsync(ct); await storage.DeleteAsync(stored.StorageKey, ct); throw;
        }
        return Results.Created($"/api/v1/admin/media/{row.Id}", new { row.Id, row.Title, row.AltText, row.ContentType, row.Size, row.Sha256, row.License, row.Visibility, row.Version });
    }

    private static async Task<IResult> Update(Guid id, MediaUpdateRequest req, HttpContext ctx, ClaimsPrincipal principal, AppDbContext db, CancellationToken ct)
    {
        if (req.Title.Trim().Length is < 1 or > 240 || req.License.Trim().Length is < 1 or > 200 || req.AltText?.Length > 500 || req.Visibility is not ("Draft" or "Public")) return Results.BadRequest(new { error = "invalid_media_metadata" });
        var row = await db.MediaAssets.FirstOrDefaultAsync(x => x.Id == id && x.ArchivedAt == null, ct); if (row is null) return Results.NotFound();
        if (req.Visibility == "Public" && row.ContentType.StartsWith("image/", StringComparison.OrdinalIgnoreCase) && string.IsNullOrWhiteSpace(req.AltText)) return Results.BadRequest(new { error = "public_image_alt_text_required" });
        if (!Guid.TryParse(ctx.Request.Headers.IfMatch.ToString().Trim('"'), out var expected)) return Results.StatusCode(428);
        if (row.Version != expected) return Results.Conflict(new { error = "version_conflict", currentVersion = row.Version });
        row.Title = req.Title.Trim(); row.AltText = string.IsNullOrWhiteSpace(req.AltText) ? null : req.AltText.Trim(); row.License = req.License.Trim(); row.Visibility = req.Visibility; row.Version = Guid.NewGuid(); row.UpdatedAt = DateTimeOffset.UtcNow;
        var actor = Guid.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var a) ? a : (Guid?)null;
        db.AuditRecords.Add(new AuditRecord { ActorId = actor, Action = "media.update", EntityType = "media", EntityId = id.ToString(), CreatedAt = row.UpdatedAt });
        try { await db.SaveChangesAsync(ct); } catch (DbUpdateConcurrencyException) { return Results.Conflict(new { error = "version_conflict" }); }
        return Results.Ok(new { row.Id, row.Version, row.Visibility });
    }

    private static async Task<IResult> Archive(Guid id, ClaimsPrincipal principal, AppDbContext db, CancellationToken ct)
    {
        var row = await db.MediaAssets.FirstOrDefaultAsync(x => x.Id == id && x.ArchivedAt == null, ct); if (row is null) return Results.NotFound();
        row.ArchivedAt = DateTimeOffset.UtcNow; row.Visibility = "Draft"; row.Version = Guid.NewGuid(); row.UpdatedAt = row.ArchivedAt.Value;
        db.AuditRecords.Add(new AuditRecord { ActorId = Guid.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var actor) ? actor : null, Action = "media.archive", EntityType = "media", EntityId = id.ToString(), CreatedAt = row.UpdatedAt });
        await db.SaveChangesAsync(ct); return Results.NoContent();
    }

    private static async Task<IResult> DownloadPrivate(Guid id, AppDbContext db, ILocalMediaStorage storage, HttpContext ctx, CancellationToken ct)
    {
        var row = await db.MediaAssets.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id && x.ArchivedAt == null, ct); if (row is null) return Results.NotFound();
        ctx.Response.Headers.CacheControl = "no-store"; ctx.Response.Headers.XContentTypeOptions = "nosniff";
        try { var stream = await storage.OpenReadAsync(row.StorageKey, ct); return Results.File(stream, row.ContentType, SafeDownloadName(row), enableRangeProcessing: true); }
        catch (FileNotFoundException) { return Results.NotFound(); }
    }

    private static async Task<IResult> DownloadPublic(Guid id, AppDbContext db, ILocalMediaStorage storage, HttpContext ctx, CancellationToken ct)
    {
        var row = await db.MediaAssets.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id && x.ArchivedAt == null && x.Visibility == "Public", ct); if (row is null) return Results.NotFound();
        ctx.Response.Headers.CacheControl = "no-store"; ctx.Response.Headers.XContentTypeOptions = "nosniff";
        try
        {
            var stream = await storage.OpenReadAsync(row.StorageKey, ct);
            return row.ContentType == "application/pdf"
                ? Results.File(stream, row.ContentType, SafeDownloadName(row), enableRangeProcessing: true)
                : Results.File(stream, row.ContentType, enableRangeProcessing: true);
        }
        catch (FileNotFoundException) { return Results.NotFound(); }
    }

    private static string SafeDownloadName(MediaAsset row)
    {
        var extension = row.ContentType switch { "image/jpeg" => ".jpg", "image/png" => ".png", "image/webp" => ".webp", "application/pdf" => ".pdf", _ => ".bin" };
        return $"{row.Id:N}{extension}";
    }
}
