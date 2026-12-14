using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using PersonalBranding.Api.Content;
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
        api.MapPut("/admin/media/{id:guid}", Update).RequireAuthorization("AdminMfa").AddEndpointFilter<EditorialLockFilter>();
        api.MapPost("/admin/media/{id:guid}/archive", Archive).RequireAuthorization("AdminMfa").AddEndpointFilter<EditorialLockFilter>();
        api.MapGet("/admin/media/{id:guid}/download", DownloadPrivate).RequireAuthorization("AdminMfa");
        api.MapGet("/admin/resources/{contentVariantId:guid}/versions", ResourceVersions).RequireAuthorization("AdminMfa");
        api.MapGet("/public/media/{id:guid}", DownloadPublic).AllowAnonymous();
        api.MapGet("/public/resources/{contentVariantId:guid}/downloads", PublicResourceDownloads).AllowAnonymous();
        api.MapGet("/public/resources/{contentVariantId:guid}/downloads/{mediaId:guid}", DownloadResource).AllowAnonymous();
    }

    private static async Task<IResult> List(int? page, int? pageSize, bool? publicImages,
        AppDbContext db, HttpContext ctx, CancellationToken ct)
    {
        ctx.Response.Headers.CacheControl = "no-store";
        var currentPage = page ?? 1;
        var limit = pageSize ?? 200;
        var offset = ((long)currentPage - 1) * limit;
        if (currentPage < 1 || limit is < 1 or > 200 || offset >= int.MaxValue)
            return Results.BadRequest(new { error = "invalid_pagination" });

        var query = db.MediaAssets.AsNoTracking();
        if (publicImages == true)
            query = query.Where(x => x.Visibility == "Public" && x.ArchivedAt == null
                && x.ResourceContentVariantId == null && x.ContentType.StartsWith("image/"));
        var rows = await query.OrderByDescending(x => x.CreatedAt).ThenBy(x => x.Id)
            .Skip((int)offset).Take(limit + 1)
            .Select(x => new { x.Id, x.ResourceContentVariantId, x.VersionNumber, x.PreviousVersionId, x.Title, x.AltText, x.OriginalFilename, x.ContentType, x.Size, x.Sha256, x.License, x.Visibility, x.Version, x.CreatedAt, x.UpdatedAt, x.ArchivedAt, x.UploadedBy }).ToListAsync(ct);
        return Results.Ok(new { items = rows.Take(limit), page = currentPage, pageSize = limit, hasMore = rows.Count > limit });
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
        Guid? resourceVariantId = null;
        if (!string.IsNullOrWhiteSpace(form["resourceVariantId"]))
        {
            if (!Guid.TryParse(form["resourceVariantId"], out var parsedResource)) return Results.BadRequest(new { error = "invalid_resource_variant" });
            resourceVariantId = parsedResource;
        }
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
        MediaAsset? previousVersion = null;
        var versionNumber = 1;
        if (resourceVariantId is Guid contentVariantId)
        {
            var variant = await db.ContentVariants.Include(x => x.ContentItem).FirstOrDefaultAsync(x => x.Id == contentVariantId && x.ContentItem.Kind == ContentKind.Resource, ct);
            if (variant is null) return Results.BadRequest(new { error = "resource_variant_required" });
            if (visibility == "Public" && variant.Status != PublicationStatus.Published) return Results.Conflict(new { error = "resource_must_be_published" });
            await db.Database.ExecuteSqlInterpolatedAsync($"SELECT pg_advisory_xact_lock(hashtext({$"resource-version:{contentVariantId}"}))", ct);
            previousVersion = await db.MediaAssets.Where(x => x.ResourceContentVariantId == contentVariantId).OrderByDescending(x => x.VersionNumber).FirstOrDefaultAsync(ct);
            versionNumber = (previousVersion?.VersionNumber ?? 0) + 1;
            if (visibility == "Public" && previousVersion is { Visibility: "Public" }) { previousVersion.Visibility = "Draft"; previousVersion.Version = Guid.NewGuid(); previousVersion.UpdatedAt = DateTimeOffset.UtcNow; }
        }
        StoredMedia stored;
        try
        {
            await using var stream = file.OpenReadStream();
            stored = await storage.StoreAsync(stream, file.FileName, file.ContentType, ct);
        }
        catch (MediaValidationException) { return Results.ValidationProblem(new Dictionary<string, string[]> { ["file"] = ["The upload is empty or its extension, content type, or file signature is unsupported."] }); }
        catch (UploadScannerUnavailableException) { return Results.Problem("File upload is disabled until an upload scanner is configured.", statusCode: StatusCodes.Status503ServiceUnavailable); }
        catch (UploadScanFailedException) { return Results.Problem("File inspection failed; the upload was rejected.", statusCode: StatusCodes.Status503ServiceUnavailable); }
        var row = new MediaAsset { StorageKey = stored.StorageKey, OriginalFilename = Path.GetFileName(file.FileName), ContentType = stored.ContentType, Size = stored.Size, Sha256 = stored.Sha256, Title = title, AltText = string.IsNullOrWhiteSpace(altText) ? null : altText, License = license, Visibility = visibility, ResourceContentVariantId = resourceVariantId, VersionNumber = versionNumber, PreviousVersionId = previousVersion?.Id, UploadedBy = actor, CreatedAt = now, UpdatedAt = now };
        db.MediaAssets.Add(row); db.AuditRecords.Add(new AuditRecord { ActorId = actor, Action = "media.upload", EntityType = "media", EntityId = row.Id.ToString(), CreatedAt = now });
        try { await db.SaveChangesAsync(ct); await tx.CommitAsync(ct); }
        catch
        {
            await tx.RollbackAsync(ct); await storage.DeleteAsync(stored.StorageKey, ct); throw;
        }
        return Results.Created($"/api/v1/admin/media/{row.Id}", new { row.Id, row.ResourceContentVariantId, row.VersionNumber, row.PreviousVersionId, row.Title, row.AltText, row.ContentType, row.Size, row.Sha256, row.License, row.Visibility, row.Version });
    }

    private static async Task<IResult> Update(Guid id, MediaUpdateRequest req, HttpContext ctx, ClaimsPrincipal principal, AppDbContext db, CancellationToken ct)
    {
        if (req.Title?.Trim().Length is not (>= 1 and <= 240) || req.License?.Trim().Length is not (>= 1 and <= 200) || req.AltText?.Length > 500 || req.Visibility is not ("Draft" or "Public")) return Results.BadRequest(new { error = "invalid_media_metadata" });
        var row = await db.MediaAssets.FirstOrDefaultAsync(x => x.Id == id && x.ArchivedAt == null, ct); if (row is null) return Results.NotFound();
        if (req.Visibility == "Public" && row.ContentType.StartsWith("image/", StringComparison.OrdinalIgnoreCase) && string.IsNullOrWhiteSpace(req.AltText)) return Results.BadRequest(new { error = "public_image_alt_text_required" });
        if (!Guid.TryParse(ctx.Request.Headers.IfMatch.ToString().Trim('"'), out var expected)) return Results.StatusCode(428);
        if (row.Version != expected) return Results.Conflict(new { error = "version_conflict", currentVersion = row.Version });
        MediaAsset? demoted = null;
        if (req.Visibility == "Public" && row.ResourceContentVariantId is Guid resourceVariantId)
        {
            if (!await IsPublishedResource(resourceVariantId, db, ct)) return Results.Conflict(new { error = "resource_must_be_published" });
            var latestId = await db.MediaAssets.Where(x => x.ResourceContentVariantId == resourceVariantId && x.ArchivedAt == null)
                .OrderByDescending(x => x.VersionNumber).Select(x => (Guid?)x.Id).FirstOrDefaultAsync(ct);
            if (latestId != row.Id) return Results.Conflict(new { error = "only_latest_resource_version_can_be_public" });
            demoted = await db.MediaAssets.FirstOrDefaultAsync(x => x.ResourceContentVariantId == resourceVariantId && x.Id != row.Id && x.Visibility == "Public" && x.ArchivedAt == null, ct);
        }
        var now = DateTimeOffset.UtcNow;
        row.Title = req.Title.Trim(); row.AltText = string.IsNullOrWhiteSpace(req.AltText) ? null : req.AltText.Trim(); row.License = req.License.Trim(); row.Visibility = req.Visibility; row.Version = Guid.NewGuid(); row.UpdatedAt = now;
        if (demoted is not null) { demoted.Visibility = "Draft"; demoted.Version = Guid.NewGuid(); demoted.UpdatedAt = now; }
        var actor = Guid.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var a) ? a : (Guid?)null;
        db.AuditRecords.Add(new AuditRecord { ActorId = actor, Action = "media.update", EntityType = "media", EntityId = id.ToString(), CreatedAt = row.UpdatedAt });
        if (demoted is not null) db.AuditRecords.Add(new AuditRecord { ActorId = actor, Action = "media.demote-previous-resource-version", EntityType = "media", EntityId = demoted.Id.ToString(), CreatedAt = now });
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
        var row = await db.MediaAssets.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, ct); if (row is null) return Results.NotFound();
        ctx.Response.Headers.CacheControl = "no-store"; ctx.Response.Headers.XContentTypeOptions = "nosniff";
        try { var stream = await storage.OpenReadAsync(row.StorageKey, ct); return Results.File(stream, row.ContentType, SafeDownloadName(row), enableRangeProcessing: true); }
        catch (FileNotFoundException) { return Results.NotFound(); }
    }

    private static async Task<IResult> DownloadPublic(Guid id, AppDbContext db, ILocalMediaStorage storage, HttpContext ctx, CancellationToken ct)
    {
        var row = await db.MediaAssets.AsNoTracking().Where(x => x.Id == id && x.ArchivedAt == null && x.Visibility == "Public")
            .Where(x => x.ResourceContentVariantId == null || db.ContentVariants.Any(v => v.Id == x.ResourceContentVariantId
                && v.Status == PublicationStatus.Published && v.ContentItem.Kind == ContentKind.Resource)).SingleOrDefaultAsync(ct);
        if (row is null) return Results.NotFound();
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

    private static async Task<IResult> PublicResourceDownloads(Guid contentVariantId, AppDbContext db, HttpContext ctx, CancellationToken ct)
    {
        ctx.Response.Headers.CacheControl = "no-store";
        await using var tx = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.RepeatableRead, ct);
        if (!await IsPublishedResource(contentVariantId, db, ct)) return Results.NotFound();
        var items = await db.MediaAssets.AsNoTracking().Where(x => x.ResourceContentVariantId == contentVariantId && x.ArchivedAt == null && x.Visibility == "Public")
            .OrderByDescending(x => x.VersionNumber).Select(x => new { id = x.Id, x.Title, x.AltText, x.ContentType, x.Size, x.License, x.VersionNumber, download = $"/api/v1/public/resources/{contentVariantId}/downloads/{x.Id}" }).ToListAsync(ct);
        return Results.Ok(new { items });
    }

    private static async Task<IResult> DownloadResource(Guid contentVariantId, Guid mediaId, AppDbContext db, ILocalMediaStorage storage, HttpContext ctx, CancellationToken ct)
    {
        ctx.Response.Headers.CacheControl = "no-store"; ctx.Response.Headers.XContentTypeOptions = "nosniff";
        var row = await db.MediaAssets.AsNoTracking()
            .Where(x => x.Id == mediaId && x.ResourceContentVariantId == contentVariantId && x.Visibility == "Public" && x.ArchivedAt == null)
            .Where(x => db.ContentVariants.Any(v => v.Id == contentVariantId
                && v.Status == PublicationStatus.Published && v.ContentItem.Kind == ContentKind.Resource)).SingleOrDefaultAsync(ct);
        if (row is null) return Results.NotFound();
        try { var stream = await storage.OpenReadAsync(row.StorageKey, ct); return Results.File(stream, row.ContentType, SafeDownloadName(row), enableRangeProcessing: true); }
        catch (FileNotFoundException) { return Results.NotFound(); }
    }

    private static async Task<IResult> ResourceVersions(Guid contentVariantId, AppDbContext db, HttpContext ctx, CancellationToken ct)
    {
        ctx.Response.Headers.CacheControl = "no-store";
        var exists = await db.ContentVariants.AsNoTracking().AnyAsync(x => x.Id == contentVariantId && x.ContentItem.Kind == ContentKind.Resource, ct);
        if (!exists) return Results.NotFound();
        return Results.Ok(await db.MediaAssets.AsNoTracking().Where(x => x.ResourceContentVariantId == contentVariantId).OrderByDescending(x => x.VersionNumber)
            .Select(x => new { x.Id, x.VersionNumber, x.PreviousVersionId, x.Title, x.ContentType, x.Size, x.Sha256, x.License, x.Visibility, x.CreatedAt, x.ArchivedAt, x.Version }).ToListAsync(ct));
    }

    private static Task<bool> IsPublishedResource(Guid contentVariantId, AppDbContext db, CancellationToken ct) => db.ContentVariants.AsNoTracking().AnyAsync(x => x.Id == contentVariantId && x.ContentItem.Kind == ContentKind.Resource && x.Status == PublicationStatus.Published, ct);

    private static string SafeDownloadName(MediaAsset row)
    {
        var extension = row.ContentType switch { "image/jpeg" => ".jpg", "image/png" => ".png", "image/webp" => ".webp", "application/pdf" => ".pdf", _ => ".bin" };
        return $"{row.Id:N}{extension}";
    }
}
