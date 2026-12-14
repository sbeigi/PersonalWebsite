using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.WebUtilities;
using PersonalBranding.Api.Features;
using PersonalBranding.Api.Infrastructure;
using Npgsql;

namespace PersonalBranding.Api.Content;

public sealed record ContentWriteRequest(string Kind, string Locale, string Slug, string Status, string Title, string? Summary, string Body, string? SeoTitle, string? SeoDescription, string? ImageAltText, bool IsFeatured, int? FeaturedOrder, string? HeroPrimaryActionLabel, string? HeroPrimaryActionHref, string? HeroSecondaryActionLabel, string? HeroSecondaryActionHref);
public sealed record PreviewTokenPayload(Guid ContentId, string Locale, long ExpiresAtUnix);
public sealed record SharedMetadataRequest([property: System.Text.Json.Serialization.JsonRequired] Guid? CategoryId, [property: System.Text.Json.Serialization.JsonRequired] Guid? SeriesId, [property: System.Text.Json.Serialization.JsonRequired] int? SeriesOrder, [property: System.Text.Json.Serialization.JsonRequired] Guid[]? TagIds, [property: System.Text.Json.Serialization.JsonRequired] Guid[]? RelatedContentIds);
public static partial class ContentEndpoints
{
    private static readonly string[] Locales = ["fa", "en", "tr"];
    private static readonly string[] Kinds = ["Page", "Article", "Project", "Resource"];
    private static readonly string[] States = ["Draft", "Review", "Published", "Archived"];
    public static void MapContentEndpoints(this IEndpointRouteBuilder routes)
    {
        var api = routes.MapGroup("/api/v1").WithTags("Content");
        api.MapGet("/public/{kind}/{locale}", PublicList).AllowAnonymous();
        api.MapGet("/public/{kind}/{locale}/{slug}", PublicRead).AllowAnonymous();
        api.MapGet("/preview/{id:guid}/{locale}", PreviewRead).AllowAnonymous();
        api.MapGet("/content", AdminList).RequireAuthorization("AdminMfa");
        api.MapGet("/content/{id:guid}/{locale}", AdminRead).RequireAuthorization("AdminMfa");
        api.MapPost("/content/{id:guid}/{locale}", CreateTranslation).RequireAuthorization("AdminMfa").AddEndpointFilter<EditorialLockFilter>();
        api.MapGet("/content/{id:guid}/{locale}/structured", ReadStructured).RequireAuthorization("AdminMfa");
        api.MapPut("/content/{id:guid}/{locale}/structured", WriteStructured).RequireAuthorization("AdminMfa").RequireRateLimiting("write").AddEndpointFilter<EditorialLockFilter>();
        api.MapGet("/content/{id:guid}/{locale}/article", ReadArticleMetadata).RequireAuthorization("AdminMfa");
        api.MapPut("/content/{id:guid}/{locale}/article", WriteArticleMetadata).RequireAuthorization("AdminMfa").RequireRateLimiting("write").AddEndpointFilter<EditorialLockFilter>();
        api.MapGet("/content/{id:guid}/{locale}/revisions", Revisions).RequireAuthorization("AdminMfa");
        api.MapPost("/content/{id:guid}/{locale}/revisions/{revisionId:guid}/restore", RestoreRevision).RequireAuthorization("AdminMfa").RequireRateLimiting("write").AddEndpointFilter<EditorialLockFilter>();
        api.MapPost("/content/{id:guid}/{locale}/preview-token", CreatePreviewToken).RequireAuthorization("AdminMfa");
        api.MapPost("/content", Create).RequireAuthorization("AdminMfa").RequireRateLimiting("write").AddEndpointFilter<EditorialLockFilter>();
        api.MapPut("/content/{id:guid}/shared", UpdateShared).RequireAuthorization("AdminMfa").RequireRateLimiting("write").AddEndpointFilter<EditorialLockFilter>();
        api.MapPut("/content/{id:guid}/{locale}", Update).RequireAuthorization("AdminMfa").RequireRateLimiting("write").AddEndpointFilter<EditorialLockFilter>();
        api.MapPost("/content/{id:guid}/{locale}/publish", Publish).RequireAuthorization("AdminMfa").AddEndpointFilter<EditorialLockFilter>();
        api.MapPost("/content/{id:guid}/{locale}/unpublish", Unpublish).RequireAuthorization("AdminMfa").AddEndpointFilter<EditorialLockFilter>();
        api.MapPost("/content/{id:guid}/{locale}/archive", Archive).RequireAuthorization("AdminMfa").AddEndpointFilter<EditorialLockFilter>();
        api.MapPost("/content/{id:guid}/{locale}/restore", Restore).RequireAuthorization("AdminMfa").AddEndpointFilter<EditorialLockFilter>();
    }
    private static async Task<IResult> PublicList(string kind, string locale, [AsParameters] ContentListQuery filters, AppDbContext db, HttpContext ctx, CancellationToken ct)
    {
        if (!Kinds.Contains(kind, StringComparer.OrdinalIgnoreCase) || !Locales.Contains(locale)) return Results.NotFound();
        if (!filters.TryPage(out var offset, out var limit)) return Results.BadRequest(new { error = "invalid_pagination_or_filter" });
        var parsedKind = Enum.Parse<ContentKind>(kind, true);
        ctx.Response.Headers.CacheControl = "no-store";
        var query = filters.Filter(db.ContentVariants.AsNoTracking().Where(x => x.Locale == locale
            && x.Status == PublicationStatus.Published && x.ContentItem.Kind == parsedKind), db);
        var items = await query.OrderByDescending(x => x.IsFeatured)
            .ThenBy(x => x.FeaturedOrder == null).ThenByDescending(x => x.FeaturedOrder)
            .ThenByDescending(x => x.PublishedAt).ThenBy(x => x.Id).Skip(offset).Take(limit + 1)
            .Select(x => new { id = x.ContentItemId, kind = x.ContentItem.Kind.ToString(), x.Locale, x.Slug, x.Title, x.Summary,
                x.PublishedAt, x.Version, x.IsFeatured, x.FeaturedOrder,
                category = db.Set<ContentCategoryTranslation>().Where(c => c.CategoryId == x.ContentItem.CategoryId && c.Locale == x.Locale)
                    .Select(c => c.Name).FirstOrDefault() }).ToListAsync(ct);
        return Results.Ok(new { items = items.Take(limit), page = filters.Page ?? 1, pageSize = limit, hasMore = items.Count > limit });
    }
    private static async Task<IResult> PublicRead(string kind, string locale, string slug, AppDbContext db, HttpContext ctx, CancellationToken ct)
    {
        if (!Kinds.Contains(kind, StringComparer.OrdinalIgnoreCase) || !Locales.Contains(locale)) return Results.NotFound();
        var parsedKind = Enum.Parse<ContentKind>(kind, true);
        await using var transaction = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.RepeatableRead, ct);
        var row = await db.ContentVariants.AsNoTracking().Include(x => x.ContentItem).FirstOrDefaultAsync(x => x.Locale == locale && x.Slug == slug && x.Status == PublicationStatus.Published && x.ContentItem.Kind == parsedKind, ct);
        if (row is null) return Results.NotFound();
        ctx.Response.Headers.CacheControl = "no-store";
        var metadata = await PublicMetadata(db, row, ct);
        var structured = await PublicStructured(db, row, ct);
        await transaction.CommitAsync(ct);
        return Results.Json(new { metadata, structured, id = row.ContentItemId, variantId = row.Id, kind = row.ContentItem.Kind.ToString(), locale = row.Locale, slug = row.Slug, title = row.Title, summary = row.Summary, body = row.Body, seo = new { title = row.SeoTitle, description = row.SeoDescription }, imageAlt = row.ImageAltText, imageAltText = row.ImageAltText, isFeatured = row.IsFeatured, featuredOrder = row.FeaturedOrder, heroPrimaryActionLabel = row.HeroPrimaryActionLabel, heroPrimaryActionHref = row.HeroPrimaryActionHref, heroSecondaryActionLabel = row.HeroSecondaryActionLabel, heroSecondaryActionHref = row.HeroSecondaryActionHref, hero = new { primary = new { label = row.HeroPrimaryActionLabel, href = row.HeroPrimaryActionHref }, secondary = new { label = row.HeroSecondaryActionLabel, href = row.HeroSecondaryActionHref } }, publishedAt = row.PublishedAt, version = row.Version });
    }
    private static async Task<IResult> AdminList(string? kind, string? locale, string? status, [AsParameters] ContentListQuery filters,
        AppDbContext db, HttpContext ctx, CancellationToken ct)
    {
        ctx.Response.Headers.CacheControl = "no-store";
        if (!filters.TryPage(out var offset, out var limit) || kind is not null && !Kinds.Contains(kind, StringComparer.OrdinalIgnoreCase)
            || locale is not null && !Locales.Contains(locale) || status is not null && !States.Contains(status, StringComparer.OrdinalIgnoreCase))
            return Results.BadRequest(new { error = "invalid_pagination_or_filter" });
        var query = filters.Filter(db.ContentVariants.AsNoTracking(), db);
        if (kind is not null && Enum.TryParse<ContentKind>(kind, true, out var parsedKind)) query = query.Where(x => x.ContentItem.Kind == parsedKind);
        if (locale is not null) query = query.Where(x => x.Locale == locale);
        if (status is not null && Enum.TryParse<PublicationStatus>(status, true, out var parsedStatus)) query = query.Where(x => x.Status == parsedStatus);
        var items = await query.OrderByDescending(x => x.UpdatedAt).ThenBy(x => x.Id).Skip(offset).Take(limit + 1)
            .Select(x => new { id = x.ContentItemId, ownerId = x.ContentItem.OwnerId, variantId = x.Id, kind = x.ContentItem.Kind.ToString(),
                x.Locale, x.Slug, status = x.Status.ToString(), x.Title, x.Summary, x.SeoTitle, x.SeoDescription, x.ImageAltText,
                x.IsFeatured, x.FeaturedOrder, x.HeroPrimaryActionLabel, x.HeroPrimaryActionHref, x.HeroSecondaryActionLabel,
                x.HeroSecondaryActionHref, x.PublishedAt, x.UpdatedAt, x.Version }).ToListAsync(ct);
        return Results.Ok(new { items = items.Take(limit), page = filters.Page ?? 1, pageSize = limit, hasMore = items.Count > limit });
    }
    private static async Task<IResult> AdminRead(Guid id, string locale, AppDbContext db, HttpContext ctx, CancellationToken ct)
    {
        ctx.Response.Headers.CacheControl = "no-store";
        if (!Locales.Contains(locale)) return Results.NotFound();
        await using var transaction = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.RepeatableRead, ct);
        var x = await db.ContentVariants.AsNoTracking().Include(v => v.ContentItem).FirstOrDefaultAsync(v => v.ContentItemId == id && v.Locale == locale, ct);
        if (x is null) return Results.NotFound();
        var tags = await db.Set<ContentItemTag>().AsNoTracking().Where(t => t.ContentItemId == id).OrderBy(t => t.TagId).Select(t => t.TagId).ToArrayAsync(ct);
        var related = await db.Set<ContentRelation>().AsNoTracking().Where(r => r.SourceContentItemId == id).OrderBy(r => r.DisplayOrder).ThenBy(r => r.TargetContentItemId).Select(r => r.TargetContentItemId).ToArrayAsync(ct);
        await transaction.CommitAsync(ct);
        return Results.Ok(new { id = x.ContentItemId, ownerId = x.ContentItem.OwnerId, sharedVersion = x.ContentItem.Version, categoryId = x.ContentItem.CategoryId, seriesId = x.ContentItem.SeriesId, seriesOrder = x.ContentItem.SeriesOrder, tagIds = tags, relatedContentIds = related, variantId = x.Id, kind = x.ContentItem.Kind.ToString(), x.Locale, x.Slug, status = x.Status.ToString(), x.Title, x.Summary, x.Body, x.SeoTitle, x.SeoDescription, x.ImageAltText, x.IsFeatured, x.FeaturedOrder, x.HeroPrimaryActionLabel, x.HeroPrimaryActionHref, x.HeroSecondaryActionLabel, x.HeroSecondaryActionHref, x.PublishedAt, x.UpdatedAt, x.Version });
    }
    private static async Task<IResult> Create(ContentWriteRequest req, ClaimsPrincipal p, AppDbContext db, CancellationToken ct)
    {
        if (!Valid(req) || req.Status != "Draft" || !Guid.TryParse(p.FindFirstValue(ClaimTypes.NameIdentifier), out var actor)) return Results.ValidationProblem(new Dictionary<string, string[]> { ["request"] = ["New content starts in Draft and requires an authenticated administrator."] });
        if (await db.ContentVariants.AnyAsync(x => x.Locale == req.Locale && x.Slug == req.Slug, ct)) return Results.Conflict(new { error = "slug_already_exists" });
        var now = DateTimeOffset.UtcNow;
        var item = new ContentItem { Kind = Enum.Parse<ContentKind>(req.Kind, true), OwnerId = actor, CreatedAt = now, UpdatedAt = now };
        var row = Make(item.Id, req, now); item.Variants.Add(row); db.ContentItems.Add(item);
        db.AuditRecords.Add(Audit(p, "content.create", item.Id, now)); try { await ContentSnapshots.Save(db, [row], p, row.UpdatedAt, ct); } catch (DbUpdateException ex) when (IsUniqueViolation(ex)) { return Results.Conflict(new { error = "slug_already_exists" }); }
        return Results.Created($"/api/v1/content/{item.Id}/{row.Locale}", new { id = item.Id, locale = row.Locale, version = row.Version, isFeatured = row.IsFeatured, featuredOrder = row.FeaturedOrder, imageAltText = row.ImageAltText, heroPrimaryActionLabel = row.HeroPrimaryActionLabel, heroPrimaryActionHref = row.HeroPrimaryActionHref, heroSecondaryActionLabel = row.HeroSecondaryActionLabel, heroSecondaryActionHref = row.HeroSecondaryActionHref });
    }
    private static async Task<IResult> CreateTranslation(Guid id, string locale, ContentWriteRequest req, ClaimsPrincipal p, AppDbContext db, CancellationToken ct)
    {
        if (!Valid(req) || req.Locale != locale || req.Status != "Draft") return Results.ValidationProblem(new Dictionary<string, string[]> { ["request"] = ["New translations start in Draft."] });
        var item = await db.ContentItems.Include(x => x.Variants).FirstOrDefaultAsync(x => x.Id == id, ct); if (item is null) return Results.NotFound();
        if (item.Kind != Enum.Parse<ContentKind>(req.Kind, true)) return Results.BadRequest(new { error = "content_kind_mismatch" });
        if (item.Kind == ContentKind.Page && item.Variants.Any(x => (x.Slug is "home" or "about" || req.Slug is "home" or "about") && x.Slug != req.Slug))
            return Results.Conflict(new { error = "page_identity_mismatch" });
        if (item.Variants.Any(x => x.Locale == locale)) return Results.Conflict(new { error = "translation_exists" });
        if (await db.ContentVariants.AnyAsync(x => x.Locale == locale && x.Slug == req.Slug, ct)) return Results.Conflict(new { error = "slug_already_exists" });
        var now = DateTimeOffset.UtcNow; var row = Make(id, req, now); Touch(item, now); db.ContentVariants.Add(row);
        db.AuditRecords.Add(Audit(p, "content.translation.create", id, now)); try { await ContentSnapshots.Save(db, [row], p, row.UpdatedAt, ct); } catch (DbUpdateConcurrencyException) { return Results.Conflict(new { error = "version_conflict" }); } catch (DbUpdateException ex) when (IsUniqueViolation(ex)) { return Results.Conflict(new { error = "slug_already_exists" }); }
        return Results.Created($"/api/v1/content/{id}/{locale}", new { id, locale, version = row.Version, isFeatured = row.IsFeatured, featuredOrder = row.FeaturedOrder, imageAltText = row.ImageAltText, heroPrimaryActionLabel = row.HeroPrimaryActionLabel, heroPrimaryActionHref = row.HeroPrimaryActionHref, heroSecondaryActionLabel = row.HeroSecondaryActionLabel, heroSecondaryActionHref = row.HeroSecondaryActionHref });
    }
    private static async Task<IResult> Update(Guid id, string locale, ContentWriteRequest req, [FromHeader(Name = "If-Match")] string? ifMatch, ClaimsPrincipal p, AppDbContext db, CancellationToken ct)
    {
        if (!Valid(req) || req.Locale != locale || req.Status == "Published") return Results.ValidationProblem(new Dictionary<string, string[]> { ["request"] = ["Invalid content fields; publication uses the explicit publish route."] });
        if (!Guid.TryParse(ifMatch?.Trim('"'), out var expected)) return Results.StatusCode(428);
        var row = await db.ContentVariants.Include(x => x.ContentItem).FirstOrDefaultAsync(x => x.ContentItemId == id && x.Locale == locale, ct);
        if (row is null) return Results.NotFound();
        if (row.ContentItem.Kind != Enum.Parse<ContentKind>(req.Kind, true)) return Results.BadRequest(new { error = "content_kind_mismatch" });
        if (row.Version != expected) return Results.Conflict(new { error = "version_conflict", currentVersion = row.Version });
        if (row.ContentItem.Kind == ContentKind.Page && (row.Slug is "home" or "about" || req.Slug is "home" or "about") && row.Slug != req.Slug)
            return Results.Conflict(new { error = "page_identity_mismatch" });
        if (!CanEditTransition(row.Status, Enum.Parse<PublicationStatus>(req.Status, true))) return Results.Conflict(new { error = "invalid_workflow_transition" });
        if (await db.ContentVariants.AnyAsync(x => x.Locale == locale && x.Slug == req.Slug && x.Id != row.Id, ct)) return Results.Conflict(new { error = "slug_already_exists" });
        Apply(row, req); row.Version = Guid.NewGuid(); row.UpdatedAt = DateTimeOffset.UtcNow; Touch(row.ContentItem, row.UpdatedAt);
        db.AuditRecords.Add(Audit(p, "content.update", id, row.UpdatedAt));
        try { await ContentSnapshots.Save(db, [row], p, row.UpdatedAt, ct); } catch (DbUpdateConcurrencyException) { return Results.Conflict(new { error = "version_conflict" }); } catch (DbUpdateException ex) when (IsUniqueViolation(ex)) { return Results.Conflict(new { error = "slug_already_exists" }); }
        return Results.Ok(new { id, locale, version = row.Version, isFeatured = row.IsFeatured, featuredOrder = row.FeaturedOrder, imageAltText = row.ImageAltText, heroPrimaryActionLabel = row.HeroPrimaryActionLabel, heroPrimaryActionHref = row.HeroPrimaryActionHref, heroSecondaryActionLabel = row.HeroSecondaryActionLabel, heroSecondaryActionHref = row.HeroSecondaryActionHref });
    }
    private static async Task<IResult> UpdateShared(Guid id, SharedMetadataRequest req, [FromHeader(Name = "If-Match")] string? ifMatch, ClaimsPrincipal p, AppDbContext db, CancellationToken ct)
    {
        if (!Guid.TryParse(ifMatch?.Trim('"'), out var expected) || expected == Guid.Empty) return Results.StatusCode(428);
        var item = await db.ContentItems.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (item is null) return Results.NotFound();
        if (item.Version != expected) return Results.Conflict(new { error = "version_conflict", currentVersion = item.Version });
        if (await db.ContentVariants.AnyAsync(x => x.ContentItemId == id && x.Status == PublicationStatus.Published, ct))
            return Results.Conflict(new { error = "published_variants_exist" });
        var error = await ApplyShared(db, item, req, ct);
        if (error is not null) return error;
        var now = DateTimeOffset.UtcNow;
        Touch(item, now);
        var variants = await db.ContentVariants.Where(x => x.ContentItemId == id).ToListAsync(ct);
        foreach (var row in variants.Where(x => x.Status == PublicationStatus.Review))
        {
            row.Status = PublicationStatus.Draft;
            row.Version = Guid.NewGuid();
            row.UpdatedAt = now;
        }
        db.AuditRecords.Add(Audit(p, "content.shared.update", id, now));
        try { await ContentSnapshots.Save(db, variants, p, now, ct); }
        catch (DbUpdateConcurrencyException) { return Results.Conflict(new { error = "version_conflict" }); }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation }) { return Results.Conflict(new { error = "assignment_conflict" }); }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.ForeignKeyViolation }) { return Results.Conflict(new { error = "reference_changed" }); }
        return Results.Ok(new { id, sharedVersion = item.Version });
    }

    private static async Task<IResult?> ApplyShared(AppDbContext db, ContentItem item, SharedMetadataRequest request, CancellationToken ct)
    {
        var id = item.Id;
        var tags = request.TagIds;
        var related = request.RelatedContentIds;
        if (tags is not { Length: <= 50 } || related is not { Length: <= 50 }
            || tags.Distinct().Count() != tags.Length || related.Distinct().Count() != related.Length || related.Contains(id)
            || (request.SeriesId is null) != (request.SeriesOrder is null) || request.SeriesOrder is < 1 or > 10000
            || request.SeriesId is not null && item.Kind != ContentKind.Article)
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["shared"] = ["Invalid shared metadata, duplicate references or series order."] });

        if (request.CategoryId is Guid category && !await db.Set<ContentCategory>().AnyAsync(x => x.Id == category, ct)
            || request.SeriesId is Guid series && !await db.Set<ContentSeries>().AnyAsync(x => x.Id == series, ct)
            || await db.Set<ContentTag>().CountAsync(x => tags.Contains(x.Id), ct) != tags.Length
            || await db.ContentItems.CountAsync(x => related.Contains(x.Id), ct) != related.Length)
            return Results.ValidationProblem(new Dictionary<string, string[]> { ["shared"] = ["One or more references do not exist."] });
        if (request.SeriesId is not null && await db.ContentItems.AnyAsync(x => x.Id != id && x.SeriesId == request.SeriesId && x.SeriesOrder == request.SeriesOrder, ct))
            return Results.Conflict(new { error = "series_order_conflict" });

        var oldTags = await db.Set<ContentItemTag>().Where(x => x.ContentItemId == id).ToListAsync(ct);
        var oldRelations = await db.Set<ContentRelation>().Where(x => x.SourceContentItemId == id).ToDictionaryAsync(x => x.TargetContentItemId, ct);
        db.RemoveRange(oldTags.Where(x => !tags.Contains(x.TagId)));
        foreach (var tag in tags.Where(tag => oldTags.All(x => x.TagId != tag)))
            db.Add(new ContentItemTag { ContentItemId = id, TagId = tag });
        db.RemoveRange(oldRelations.Values.Where(x => !related.Contains(x.TargetContentItemId)));
        for (var index = 0; index < related.Length; index++)
        {
            var target = related[index];
            if (oldRelations.TryGetValue(target, out var existing)) existing.DisplayOrder = index;
            else db.Add(new ContentRelation { SourceContentItemId = id, TargetContentItemId = target, DisplayOrder = index });
        }
        item.CategoryId = request.CategoryId;
        item.SeriesId = request.SeriesId;
        item.SeriesOrder = request.SeriesOrder;
        return null;
    }
    private static async Task<IResult> Publish(Guid id, string locale, [FromHeader(Name = "If-Match")] string? ifMatch, ClaimsPrincipal p, AppDbContext db, CancellationToken ct)
    {
        if (!Guid.TryParse(ifMatch?.Trim('"'), out var expected)) return Results.StatusCode(428);
        var row = await db.ContentVariants.Include(x => x.ContentItem).FirstOrDefaultAsync(x => x.ContentItemId == id && x.Locale == locale, ct);
        if (row is null) return Results.NotFound(); if (row.Version != expected) return Results.Conflict(new { error = "version_conflict" });
        if (row.Status != PublicationStatus.Review) return Results.Conflict(new { error = "only_review_content_can_be_published" });
        if (await HasUnavailableImages(db, row, ct)) return Results.Conflict(new { error = "media_not_public" });
        row.Status = PublicationStatus.Published; row.PublishedAt ??= DateTimeOffset.UtcNow; row.UpdatedAt = DateTimeOffset.UtcNow; row.Version = Guid.NewGuid(); Touch(row.ContentItem, row.UpdatedAt); db.AuditRecords.Add(Audit(p, "content.publish", id, row.UpdatedAt));
        try { await ContentSnapshots.Save(db, [row], p, row.UpdatedAt, ct); } catch (DbUpdateConcurrencyException) { return Results.Conflict(new { error = "version_conflict" }); }
        return Results.Ok(new { id, locale, status = "Published", version = row.Version });
    }
    private static async Task<IResult> Revisions(Guid id, string locale, AppDbContext db, HttpContext ctx, CancellationToken ct)
    {
        ctx.Response.Headers.CacheControl = "no-store";
        var variant = await db.ContentVariants.AsNoTracking().FirstOrDefaultAsync(x => x.ContentItemId == id && x.Locale == locale, ct); if (variant is null) return Results.NotFound();
        return Results.Ok(await db.ContentRevisions.AsNoTracking().Where(x => x.ContentVariantId == variant.Id).OrderByDescending(x => x.CreatedAt).Take(100).Select(x => new { x.Id, x.Version, x.EditedBy, x.SnapshotJson, x.CreatedAt }).ToListAsync(ct));
    }
    private static async Task<IResult> RestoreRevision(Guid id, string locale, Guid revisionId, [FromHeader(Name = "If-Match")] string? ifMatch, [FromHeader(Name = "If-Match-Shared")] string? ifMatchShared, ClaimsPrincipal p, AppDbContext db, CancellationToken ct)
    {
        if (!Guid.TryParse(ifMatch?.Trim('"'), out var expected)) return Results.StatusCode(428);
        var row = await db.ContentVariants.Include(x => x.ContentItem).FirstOrDefaultAsync(x => x.ContentItemId == id && x.Locale == locale, ct);
        if (row is null) return Results.NotFound();
        if (row.Version != expected) return Results.Conflict(new { error = "version_conflict", currentVersion = row.Version });
        var revision = await db.ContentRevisions.AsNoTracking().FirstOrDefaultAsync(x => x.Id == revisionId && x.ContentVariantId == row.Id, ct);
        if (revision is null) return Results.NotFound();
        if (row.Status == PublicationStatus.Published) return Results.Conflict(new { error = "invalid_workflow_transition" });
        var decoded = ContentSnapshots.Read(revision.SnapshotJson, row);
        if (decoded is not { } restored || !Valid(restored.Fields)) return Results.Conflict(new { error = "invalid_revision" });
        var request = restored.Fields;
        if (row.ContentItem.Kind == ContentKind.Page && (row.Slug is "home" or "about" || request.Slug is "home" or "about") && row.Slug != request.Slug)
            return Results.Conflict(new { error = "page_identity_mismatch" });
        if (await db.ContentVariants.AnyAsync(x => x.Locale == locale && x.Slug == request.Slug && x.Id != row.Id, ct))
            return Results.Conflict(new { error = "slug_already_exists" });
        var now = DateTimeOffset.UtcNow;
        var changed = new List<ContentVariant> { row };
        try
        {
            if (restored.Snapshot is { } snapshot)
            {
                if (!Guid.TryParse(ifMatchShared?.Trim('"'), out var expectedShared) || expectedShared == Guid.Empty) return Results.StatusCode(428);
                if (row.ContentItem.Version != expectedShared) return Results.Conflict(new { error = "version_conflict", currentSharedVersion = row.ContentItem.Version });
                var current = await ContentSnapshots.LoadShared(db, row.ContentItem, ct);
                var shared = snapshot.Shared;
                if (shared.TagIds is null || shared.RelatedContentIds is null)
                    return Results.Conflict(new { error = "invalid_revision" });
                if (shared.CategoryId != current.CategoryId || shared.SeriesId != current.SeriesId || shared.SeriesOrder != current.SeriesOrder
                    || !shared.TagIds.ToHashSet().SetEquals(current.TagIds!) || !shared.RelatedContentIds.SequenceEqual(current.RelatedContentIds!))
                {
                    if (await db.ContentVariants.AnyAsync(x => x.ContentItemId == id && x.Status == PublicationStatus.Published, ct))
                        return Results.Conflict(new { error = "published_variants_exist" });
                    var error = await ApplyShared(db, row.ContentItem, shared, ct);
                    if (error is not null) return Results.Conflict(new { error = "revision_shared_references_unavailable" });
                    var reviews = await db.ContentVariants.Where(x => x.ContentItemId == id && x.Id != row.Id && x.Status == PublicationStatus.Review).ToListAsync(ct);
                    foreach (var other in reviews)
                    {
                        other.Status = PublicationStatus.Draft;
                        other.Version = Guid.NewGuid();
                        other.UpdatedAt = now;
                    }
                    changed.AddRange(reviews);
                }
                if ((row.ContentItem.Kind == ContentKind.Article) != (snapshot.Article is not null)
                    || snapshot.Article is not null && !await ApplyArticle(db, row, snapshot.Article, ct, restoring: true))
                    return Results.Conflict(new { error = "revision_article_references_unavailable" });

                Apply(row, request);
                if ((StructureKind(row) is not null) != (snapshot.Structured is not null)
                    || snapshot.Structured is not null && !await ApplyStructured(db, row, snapshot.Structured, ct, restoring: true))
                    return Results.Conflict(new { error = "revision_structure_unavailable" });
            }
            else Apply(row, request);

            row.Version = Guid.NewGuid();
            row.UpdatedAt = now;
            Touch(row.ContentItem, now);
            db.AuditRecords.Add(Audit(p, "content.revision.restore", id, now));
            await ContentSnapshots.Save(db, changed, p, now, ct);
        }
        catch (DbUpdateConcurrencyException) { return Results.Conflict(new { error = "version_conflict" }); }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.ForeignKeyViolation }) { return Results.Conflict(new { error = "reference_changed" }); }
        return Results.Ok(new { id, locale, status = "Draft", version = row.Version, sharedVersion = row.ContentItem.Version });
    }
    private static async Task<IResult> CreatePreviewToken(Guid id, string locale, AppDbContext db, IDataProtectionProvider protection, HttpContext ctx, CancellationToken ct)
    {
        var exists = await db.ContentVariants.AsNoTracking().AnyAsync(x => x.ContentItemId == id && x.Locale == locale, ct); if (!exists) return Results.NotFound();
        var expiry = DateTimeOffset.UtcNow.AddMinutes(10);
        var json = System.Text.Json.JsonSerializer.Serialize(new PreviewTokenPayload(id, locale, expiry.ToUnixTimeSeconds()));
        var token = WebEncoders.Base64UrlEncode(System.Text.Encoding.UTF8.GetBytes(protection.CreateProtector("PersonalBranding.ContentPreview.v1").Protect(json)));
        ctx.Response.Headers.CacheControl = "no-store"; ctx.Response.Headers["Referrer-Policy"] = "no-referrer";
        return Results.Ok(new { token, expiresAt = expiry, path = $"/api/v1/preview/{id}/{locale}?token={Uri.EscapeDataString(token)}" });
    }
    private static async Task<IResult> PreviewRead(Guid id, string locale, string token, AppDbContext db, IDataProtectionProvider protection, HttpContext ctx, CancellationToken ct)
    {
        ctx.Response.Headers.CacheControl = "no-store"; ctx.Response.Headers["Referrer-Policy"] = "no-referrer";
        try
        {
            var protectedText = System.Text.Encoding.UTF8.GetString(WebEncoders.Base64UrlDecode(token));
            var json = protection.CreateProtector("PersonalBranding.ContentPreview.v1").Unprotect(protectedText);
            var payload = System.Text.Json.JsonSerializer.Deserialize<PreviewTokenPayload>(json);
            if (payload is null || payload.ContentId != id || payload.Locale != locale || payload.ExpiresAtUnix <= DateTimeOffset.UtcNow.ToUnixTimeSeconds()) return Results.NotFound();
        }
        catch (Exception ex) when (ex is System.Security.Cryptography.CryptographicException or FormatException or System.Text.Json.JsonException) { return Results.NotFound(); }
        var x = await db.ContentVariants.AsNoTracking().Include(v => v.ContentItem).FirstOrDefaultAsync(v => v.ContentItemId == id && v.Locale == locale, ct);
        return x is null ? Results.NotFound() : Results.Ok(new { preview = true, id = x.ContentItemId, kind = x.ContentItem.Kind.ToString(), locale = x.Locale, x.Slug, status = x.Status.ToString(), x.Title, summary = x.Summary, body = x.Body, seo = new { title = x.SeoTitle, description = x.SeoDescription }, x.UpdatedAt, x.Version });
    }
    private static Task<IResult> Unpublish(Guid id, string locale, [FromHeader(Name = "If-Match")] string? ifMatch, ClaimsPrincipal p, AppDbContext db, CancellationToken ct) => ChangeWorkflow(id, locale, ifMatch, p, db, PublicationStatus.Review, state => state == PublicationStatus.Published, "content.unpublish", ct);
    private static Task<IResult> Archive(Guid id, string locale, [FromHeader(Name = "If-Match")] string? ifMatch, ClaimsPrincipal p, AppDbContext db, CancellationToken ct) => ChangeWorkflow(id, locale, ifMatch, p, db, PublicationStatus.Archived, state => state != PublicationStatus.Archived, "content.archive", ct);
    private static Task<IResult> Restore(Guid id, string locale, [FromHeader(Name = "If-Match")] string? ifMatch, ClaimsPrincipal p, AppDbContext db, CancellationToken ct) => ChangeWorkflow(id, locale, ifMatch, p, db, PublicationStatus.Draft, state => state == PublicationStatus.Archived, "content.restore", ct);
    private static async Task<IResult> ChangeWorkflow(Guid id, string locale, string? ifMatch, ClaimsPrincipal p, AppDbContext db, PublicationStatus target, Func<PublicationStatus, bool> allowed, string action, CancellationToken ct)
    {
        if (!Guid.TryParse(ifMatch?.Trim('"'), out var expected)) return Results.StatusCode(428);
        var row = await db.ContentVariants.Include(x => x.ContentItem).FirstOrDefaultAsync(x => x.ContentItemId == id && x.Locale == locale, ct); if (row is null) return Results.NotFound();
        if (row.Version != expected) return Results.Conflict(new { error = "version_conflict", currentVersion = row.Version });
        if (!allowed(row.Status)) return Results.Conflict(new { error = "invalid_workflow_transition", currentStatus = row.Status.ToString() });
        row.Status = target; if (target != PublicationStatus.Published) row.PublishedAt = null; row.Version = Guid.NewGuid(); row.UpdatedAt = DateTimeOffset.UtcNow; Touch(row.ContentItem, row.UpdatedAt);
        db.AuditRecords.Add(Audit(p, action, id, row.UpdatedAt));
        try { await ContentSnapshots.Save(db, [row], p, row.UpdatedAt, ct); } catch (DbUpdateConcurrencyException) { return Results.Conflict(new { error = "version_conflict" }); }
        return Results.Ok(new { id, locale, status = row.Status.ToString(), version = row.Version });
    }
    private static ContentVariant Make(Guid id, ContentWriteRequest r, DateTimeOffset now) { var x = new ContentVariant { ContentItemId = id, Locale = r.Locale, UpdatedAt = now }; Apply(x,r); return x; }
    private static void Touch(ContentItem item, DateTimeOffset now) { item.Version = Guid.NewGuid(); item.UpdatedAt = now; }
    private static void Apply(ContentVariant x, ContentWriteRequest r) { x.Locale=r.Locale; x.Slug=r.Slug.Trim(); x.Status=Enum.Parse<PublicationStatus>(r.Status,true); x.Title=r.Title.Trim(); x.Summary=Plain(r.Summary,1000); x.Body=r.Body.Trim(); x.SeoTitle=Plain(r.SeoTitle,240); x.SeoDescription=Plain(r.SeoDescription,500); x.ImageAltText=Plain(r.ImageAltText,500); x.HeroPrimaryActionLabel=Plain(r.HeroPrimaryActionLabel,240); x.HeroPrimaryActionHref=Plain(r.HeroPrimaryActionHref,500); x.HeroSecondaryActionLabel=Plain(r.HeroSecondaryActionLabel,240); x.HeroSecondaryActionHref=Plain(r.HeroSecondaryActionHref,500); x.IsFeatured=r.IsFeatured; x.FeaturedOrder=r.FeaturedOrder; x.PublishedAt=x.Status==PublicationStatus.Published ? x.PublishedAt ?? DateTimeOffset.UtcNow : null; }
    private static bool Valid(ContentWriteRequest r) => r.Kind is not null && r.Locale is not null && r.Status is not null && r.Slug is not null && r.Title is not null && r.Body is not null && Kinds.Contains(r.Kind,StringComparer.OrdinalIgnoreCase) && Locales.Contains(r.Locale) && States.Contains(r.Status,StringComparer.OrdinalIgnoreCase) && r.Slug.Length is >0 and <=180 && r.Slug.All(c => char.IsAsciiLetterOrDigit(c) || c=='-' || c=='_') && r.Title.Trim().Length is >0 and <=240 && r.Body.Length <=100_000 && (r.ImageAltText is null or { Length: <=500 }) && (r.HeroPrimaryActionLabel is null or { Length: <=240 }) && (r.HeroPrimaryActionHref is null or { Length: <=500 } && IsSafeUrl(r.HeroPrimaryActionHref)) && (r.HeroSecondaryActionLabel is null or { Length: <=240 }) && (r.HeroSecondaryActionHref is null or { Length: <=500 } && IsSafeUrl(r.HeroSecondaryActionHref)) && (r.FeaturedOrder is null or >= 0 and <= 999);
    private static bool CanEditTransition(PublicationStatus current, PublicationStatus next) => current switch { PublicationStatus.Draft => next is PublicationStatus.Draft or PublicationStatus.Review, PublicationStatus.Review => next is PublicationStatus.Review or PublicationStatus.Draft, _ => false };
    private static string? Plain(string? s,int max) { if (s is null) return null; var text=System.Text.RegularExpressions.Regex.Replace(s,"<[^>]*>"," "); text=System.Net.WebUtility.HtmlDecode(text); return text.Length>max ? text[..max] : text.Trim(); }
    private static bool IsSafeUrl(string? url) { if (string.IsNullOrWhiteSpace(url)) return true; var trimmed = url.Trim(); if (trimmed.StartsWith("/", StringComparison.Ordinal)) return !trimmed.StartsWith("//", StringComparison.Ordinal) && !trimmed.Contains('\\'); if (!Uri.TryCreate(trimmed, UriKind.Absolute, out var uri)) return false; return uri.Scheme is "http" or "https"; }
    private static AuditRecord Audit(ClaimsPrincipal p,string action,Guid id,DateTimeOffset now) { Guid? actor = Guid.TryParse(p.FindFirstValue(ClaimTypes.NameIdentifier),out var parsed) ? parsed : null; return new() { ActorId=actor,Action=action,EntityType="content",EntityId=id.ToString(),CreatedAt=now }; }
    private static bool IsUniqueViolation(DbUpdateException ex) => ex.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation };
}
