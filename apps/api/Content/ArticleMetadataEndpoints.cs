using System.Data;
using System.Security.Claims;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PersonalBranding.Api.Infrastructure;

namespace PersonalBranding.Api.Content;

public sealed record ReferenceInput(Guid? Id, string Title, string Url, string? Attribution);
public sealed record ArticleMetadata(
    [property: JsonRequired] string? AuthorName,
    [property: JsonRequired] Guid? CoverMediaId,
    ReferenceInput[] References);

public static partial class ContentEndpoints
{
    private static async Task<IResult> ReadArticleMetadata(Guid id, string locale, AppDbContext db, CancellationToken ct)
    {
        if (!Locales.Contains(locale)) return Results.NotFound();
        await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.RepeatableRead, ct);
        var row = await db.ContentVariants.AsNoTracking().Include(x => x.ContentItem)
            .SingleOrDefaultAsync(x => x.ContentItemId == id && x.Locale == locale && x.ContentItem.Kind == ContentKind.Article, ct);
        if (row is null) return Results.NotFound();
        var metadata = await LoadArticle(db, row, ct);
        await tx.CommitAsync(ct);
        return Results.Ok(new { row.Version, sharedVersion = row.ContentItem.Version, metadata });
    }

    private static async Task<IResult> WriteArticleMetadata(Guid id, string locale, ArticleMetadata request,
        [FromHeader(Name = "If-Match")] string? match, ClaimsPrincipal actor, AppDbContext db, CancellationToken ct)
    {
        if (!Locales.Contains(locale)) return Results.NotFound();
        if (!Guid.TryParse(match?.Trim('"'), out var expected) || expected == Guid.Empty) return Results.StatusCode(428);
        var row = await db.ContentVariants.Include(x => x.ContentItem)
            .SingleOrDefaultAsync(x => x.ContentItemId == id && x.Locale == locale, ct);
        if (row is null) return Results.NotFound();
        if (row.ContentItem.Kind != ContentKind.Article) return Results.BadRequest(new { error = "content_kind_mismatch" });
        if (row.Version != expected) return Results.Conflict(new { error = "version_conflict", currentVersion = row.Version });
        if (row.Status is not (PublicationStatus.Draft or PublicationStatus.Review))
            return Results.Conflict(new { error = "invalid_workflow_transition" });
        if (!await ApplyArticle(db, row, request, ct)) return Results.ValidationProblem(new Dictionary<string, string[]>
        {
            ["metadata"] = ["Check author length, public image availability, and reference IDs, titles and URLs."]
        });

        row.Status = PublicationStatus.Draft;
        row.UpdatedAt = DateTimeOffset.UtcNow;
        row.Version = Guid.NewGuid();
        Touch(row.ContentItem, row.UpdatedAt);
        db.AuditRecords.Add(Audit(actor, "content.article.update", id, row.UpdatedAt));
        try
        {
            await ContentSnapshots.Save(db, [row], actor, row.UpdatedAt, ct);
        }
        catch (DbUpdateConcurrencyException) { return Results.Conflict(new { error = "version_conflict" }); }
        return Results.Ok(new { id, locale, row.Version, sharedVersion = row.ContentItem.Version, status = row.Status.ToString() });
    }

    internal static async Task<ArticleMetadata> LoadArticle(AppDbContext db, ContentVariant row, CancellationToken ct)
    {
        var references = await db.Set<ContentReference>().AsNoTracking().Where(x => x.ContentVariantId == row.Id)
            .OrderBy(x => x.DisplayOrder).ThenBy(x => x.Id).Select(x => new ReferenceInput(x.Id, x.Title, x.Url, x.Attribution)).ToArrayAsync(ct);
        return new(row.AuthorName, row.CoverMediaId, references);
    }

    private static async Task<bool> IsPublicImage(AppDbContext db, Guid id, CancellationToken ct) =>
        await db.MediaAssets.AnyAsync(x => x.Id == id && x.ArchivedAt == null && x.Visibility == "Public"
            && x.ResourceContentVariantId == null && x.ContentType.StartsWith("image/"), ct);

    private static bool SafeExternalUrl(string? value) =>
        value is { Length: > 0 and <= 2048 } && !value.Any(char.IsControl) && !value.Contains('\\')
        && Uri.TryCreate(value.Trim(), UriKind.Absolute, out var uri)
        && uri.Scheme is "http" or "https" && uri.Host.Length > 0 && uri.UserInfo.Length == 0;

    private static async Task<bool> ApplyArticle(AppDbContext db, ContentVariant row, ArticleMetadata request, CancellationToken ct,
        bool restoring = false)
    {
        if (request.AuthorName?.Trim().Length > 240 || request.References is not { Length: <= 50 }
            || request.References.Any(x => x is null || string.IsNullOrWhiteSpace(x.Title) || x.Title.Trim().Length > 240
                || x.Attribution?.Trim().Length > 500 || !SafeExternalUrl(x.Url))
            || request.References.Select(x => x.Url.Trim()).Distinct(StringComparer.Ordinal).Count() != request.References.Length)
            return false;
        var ids = request.References.Where(x => x.Id.HasValue).Select(x => x.Id!.Value).ToArray();
        if (ids.Distinct().Count() != ids.Length || ids.Contains(Guid.Empty)) return false;
        if (request.CoverMediaId is Guid cover && !await IsPublicImage(db, cover, ct)) return false;

        var stored = await db.Set<ContentReference>().Where(x => x.ContentVariantId == row.Id).ToDictionaryAsync(x => x.Id, ct);
        if (restoring)
        {
            if (await db.Set<ContentReference>().AnyAsync(x => ids.Contains(x.Id) && x.ContentVariantId != row.Id, ct)) return false;
        }
        else if (ids.Any(id => !stored.ContainsKey(id))) return false;

        db.RemoveRange(stored.Values.Where(x => !ids.Contains(x.Id)));
        for (var index = 0; index < request.References.Length; index++)
        {
            var input = request.References[index];
            if (input.Id is not Guid referenceId || !stored.TryGetValue(referenceId, out var reference))
            {
                reference = new ContentReference { Id = input.Id ?? Guid.NewGuid(), ContentVariantId = row.Id };
                db.Add(reference);
            }
            reference.Title = input.Title.Trim();
            reference.Url = input.Url.Trim();
            reference.Attribution = input.Attribution?.Trim();
            reference.DisplayOrder = index;
        }
        row.AuthorName = request.AuthorName?.Trim();
        row.CoverMediaId = request.CoverMediaId;
        return true;
    }

    private static async Task<object> PublicMetadata(AppDbContext db, ContentVariant row, CancellationToken ct)
    {
        var item = row.ContentItem;
        var category = await db.Set<ContentCategoryTranslation>().AsNoTracking()
            .Where(x => x.CategoryId == item.CategoryId && x.Locale == row.Locale)
            .Select(x => new { id = x.CategoryId, x.Name }).SingleOrDefaultAsync(ct);
        var tags = await db.Set<ContentTagTranslation>().AsNoTracking()
            .Where(x => x.Locale == row.Locale && db.Set<ContentItemTag>().Any(link => link.TagId == x.TagId && link.ContentItemId == item.Id))
            .OrderBy(x => x.Name).ThenBy(x => x.TagId).Select(x => new { id = x.TagId, x.Name }).ToArrayAsync(ct);
        var series = await db.Set<ContentSeriesTranslation>().AsNoTracking()
            .Where(x => x.SeriesId == item.SeriesId && x.Locale == row.Locale)
            .Select(x => new { id = x.SeriesId, x.Name, order = item.SeriesOrder }).SingleOrDefaultAsync(ct);
        var related = await (from link in db.Set<ContentRelation>().AsNoTracking()
                             join variant in db.ContentVariants.AsNoTracking() on link.TargetContentItemId equals variant.ContentItemId
                             where link.SourceContentItemId == item.Id && variant.Locale == row.Locale && variant.Status == PublicationStatus.Published
                             orderby link.DisplayOrder, variant.Id
                             select new { id = variant.ContentItemId, kind = variant.ContentItem.Kind.ToString(), variant.Slug, variant.Title })
            .Take(50).ToArrayAsync(ct);
        var article = item.Kind == ContentKind.Article ? await LoadArticle(db, row, ct) : null;
        var coverImage = await db.MediaAssets.AsNoTracking().Where(x => x.Id == row.CoverMediaId && x.ArchivedAt == null
            && x.Visibility == "Public" && x.ResourceContentVariantId == null && x.ContentType.StartsWith("image/"))
            .Select(x => new { x.Id, x.AltText }).SingleOrDefaultAsync(ct);
        var cover = coverImage is null ? null : $"/api/v1/public/media/{coverImage.Id}";
        return new
        {
            category, tags, series, related, authorName = article?.AuthorName, cover, coverAlt = row.ImageAltText ?? coverImage?.AltText,
            references = article?.References.Where(x => SafeExternalUrl(x.Url)).Select(x => new { x.Title, x.Url, x.Attribution }),
            row.UpdatedAt
        };
    }
}
