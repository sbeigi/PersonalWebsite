using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using PersonalBranding.Api.Infrastructure;
using PersonalBranding.Api.Features;

namespace PersonalBranding.Api.Content;

internal sealed record CmsSnapshot(
    [property: JsonRequired] int SchemaVersion,
    [property: JsonRequired] ContentWriteRequest Content,
    [property: JsonRequired] SharedMetadataRequest Shared,
    [property: JsonRequired] ArticleMetadata? Article,
    [property: JsonRequired] StructuredData? Structured,
    [property: JsonRequired] DateTimeOffset? PublishedAt);

internal static class ContentSnapshots
{
    internal static ContentWriteRequest Fields(ContentVariant row) => new(row.ContentItem.Kind.ToString(), row.Locale,
        row.Slug, row.Status.ToString(), row.Title, row.Summary, row.Body, row.SeoTitle, row.SeoDescription,
        row.ImageAltText, row.IsFeatured, row.FeaturedOrder, row.HeroPrimaryActionLabel, row.HeroPrimaryActionHref,
        row.HeroSecondaryActionLabel, row.HeroSecondaryActionHref);

    internal static async Task Save(AppDbContext db, IReadOnlyCollection<ContentVariant> rows, ClaimsPrincipal actor,
        DateTimeOffset at, CancellationToken ct)
    {
        if (db.Database.CurrentTransaction is null)
            throw new InvalidOperationException("Editorial snapshots require an active transaction.");
        await db.SaveChangesAsync(ct);
        foreach (var row in rows)
            db.ContentRevisions.Add(await Capture(db, row, actor, at, ct));
        if (rows.Count > 0) await db.SaveChangesAsync(ct);
    }

    private static async Task<ContentRevision> Capture(AppDbContext db, ContentVariant row, ClaimsPrincipal actor,
        DateTimeOffset at, CancellationToken ct)
    {
        var item = row.ContentItem ?? await db.ContentItems.FindAsync([row.ContentItemId], ct)
            ?? throw new InvalidOperationException("Snapshot content identity is missing.");
        row.ContentItem = item;
        var shared = await LoadShared(db, item, ct);
        var article = item.Kind == ContentKind.Article ? await ContentEndpoints.LoadArticle(db, row, ct) : null;
        var structure = await ContentEndpoints.LoadStructured(db, row, ct);
        var snapshot = new CmsSnapshot(1, Fields(row), shared, article, structure, row.PublishedAt);
        return new()
        {
            ContentVariantId = row.Id, Version = row.Version,
            EditedBy = Guid.TryParse(actor.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null,
            SnapshotJson = JsonSerializer.Serialize(snapshot), CreatedAt = at
        };
    }

    internal static async Task<SharedMetadataRequest> LoadShared(AppDbContext db, ContentItem item, CancellationToken ct)
    {
        var tags = await db.Set<ContentItemTag>().AsNoTracking().Where(t => t.ContentItemId == item.Id)
            .OrderBy(t => t.TagId).Select(t => t.TagId).ToArrayAsync(ct);
        var related = await db.Set<ContentRelation>().AsNoTracking().Where(r => r.SourceContentItemId == item.Id)
            .OrderBy(r => r.DisplayOrder).ThenBy(r => r.TargetContentItemId).Select(r => r.TargetContentItemId).ToArrayAsync(ct);
        return new(item.CategoryId, item.SeriesId, item.SeriesOrder, tags, related);
    }

    internal static (ContentWriteRequest Fields, CmsSnapshot? Snapshot)? Read(string json, ContentVariant current)
    {
        try
        {
            if (JsonNode.Parse(json) is not JsonObject node) return null;
            if (node.Any(x => x.Key.Equals(nameof(CmsSnapshot.SchemaVersion), StringComparison.OrdinalIgnoreCase)))
            {
                var snapshot = node.Deserialize<CmsSnapshot>();
                if (snapshot is not { SchemaVersion: 1, Content: not null, Shared: not null }
                    || snapshot.Content.Kind != current.ContentItem.Kind.ToString() || snapshot.Content.Locale != current.Locale)
                    return null;
                if (!HasRequiredShape(node, JsonSerializer.SerializeToNode(snapshot))) return null;
                return (snapshot.Content with { Status = "Draft" }, snapshot);
            }

            // Legacy rows contain only localized fields and may predate some flat CMS fields.
            if (node[nameof(ContentWriteRequest.Locale)]?.GetValue<string>() != current.Locale
                || node[nameof(ContentWriteRequest.Slug)] is null || node[nameof(ContentWriteRequest.Title)] is null
                || node[nameof(ContentWriteRequest.Body)] is null) return null;
            var merged = JsonSerializer.SerializeToNode(Fields(current))!.AsObject();
            foreach (var (key, value) in node)
                if (merged.ContainsKey(key) && key is not ("Kind" or "Locale" or "Status")) merged[key] = value?.DeepClone();
            var legacy = merged.Deserialize<ContentWriteRequest>();
            return legacy is null ? null : (legacy with { Status = "Draft" }, null);
        }
        catch (Exception e) when (e is JsonException or InvalidOperationException or FormatException)
        {
            return null;
        }
    }

    private static bool HasRequiredShape(JsonNode? supplied, JsonNode? typed) => typed switch
    {
        JsonObject obj => supplied is JsonObject input && obj.All(p => input.TryGetPropertyValue(p.Key, out var value)
            && HasRequiredShape(value, p.Value)),
        JsonArray array => supplied is JsonArray input && input.Count == array.Count
            && Enumerable.Range(0, array.Count).All(index => HasRequiredShape(input[index], array[index])),
        _ => true
    };

}

